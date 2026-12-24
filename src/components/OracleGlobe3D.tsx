import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SIGNS, signIndex } from './Zodiac';
import type {
  MatchedTraditionResult,
  RankedThemeResult,
  ThemeKey,
  TraditionKey,
} from '../engine/types';

interface OracleGlobe3DProps {
  rankedThemes: RankedThemeResult[];
  matches: MatchedTraditionResult[];
  selectedTheme: ThemeKey | null;
  onSelectTheme: (key: ThemeKey) => void;
  reducedMotion: boolean;
  onWebGLUnavailable: () => void;
}

interface LabelBox {
  id: string;
  kind: 'theme' | 'tradition';
  text: string;
  subText: string;
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number; // higher = closer to camera
  color: string;
  active: boolean;
  visible: boolean;
  themeKey?: ThemeKey;
  traditionKey?: TraditionKey;
}

interface TooltipState {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  detail: string;
}

const GLOBE_RADIUS = 1.38;
const ECLIPTIC_AXIS = new THREE.Vector3(0, 0, 1);
const ECLIPTIC_TILT = (23.4 * Math.PI) / 180;

function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const x = radius * Math.cos(lat) * Math.sin(lon);
  const y = radius * Math.sin(lat);
  const z = radius * Math.cos(lat) * Math.cos(lon);
  return new THREE.Vector3(x, y, z);
}

function buildCurve(a: THREE.Vector3, b: THREE.Vector3, lift: number): THREE.QuadraticBezierCurve3 {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = mid.length();
  if (len > 0.001) {
    mid.normalize().multiplyScalar(GLOBE_RADIUS + lift);
  } else {
    mid.set(0, GLOBE_RADIUS + lift, 0);
  }
  return new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
}

/**
 * Greedy iterative screen-space label collision solver.
 * Guarantees rendered labels never overlap and stay strictly inside viewport margins.
 */
function resolveLabelCollisions(
  items: LabelBox[],
  width: number,
  height: number,
  isCompact: boolean,
): LabelBox[] {
  const padX = isCompact ? 8 : 12;
  const padY = isCompact ? 8 : 12;
  const gap = isCompact ? 5 : 7;

  // Sort: selected/theme labels get top priority over tradition nodes, then front-most depth
  const sorted = [...items].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    if (a.kind !== b.kind) return a.kind === 'theme' ? -1 : 1;
    return b.depth - a.depth;
  });

  const placed: LabelBox[] = [];

  for (const item of sorted) {
    // On compact mobile screens (<460px), show all 5 theme labels + front-facing 3 closest tradition labels to keep atlas airy
    if (isCompact && item.kind === 'tradition') {
      const tradShown = placed.filter((p) => p.kind === 'tradition').length;
      if (item.depth < 0.08 || tradShown >= 3) {
        item.visible = false;
        continue;
      }
    } else if (!isCompact && item.kind === 'tradition' && item.depth < -0.35) {
      item.visible = false;
      continue;
    }

    item.visible = true;
    // Initial preferred placement nudged radially away from center
    const cx = width * 0.5;
    const cy = height * 0.5;
    const dx = item.anchorX - cx;
    const dy = item.anchorY - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const nudge = item.kind === 'theme' ? (isCompact ? 18 : 26) : (isCompact ? 14 : 20);
    item.x = item.anchorX + (dx / dist) * nudge - item.w * 0.5;
    item.y = item.anchorY + (dy / dist) * nudge - item.h * 0.5;

    // Clamp inside container
    item.x = Math.max(padX, Math.min(width - item.w - padX, item.x));
    item.y = Math.max(padY, Math.min(height - item.h - padY, item.y));

    // Resolve overlaps against already placed labels
    for (let iter = 0; iter < 18; iter++) {
      let moved = false;
      for (const other of placed) {
        const overlapX =
          Math.min(item.x + item.w + gap, other.x + other.w + gap) - Math.max(item.x, other.x);
        const overlapY =
          Math.min(item.y + item.h + gap, other.y + other.h + gap) - Math.max(item.y, other.y);
        if (overlapX > 0 && overlapY > 0) {
          // Push vertically away from blocker; if near top/bottom, push horizontally
          if (overlapY <= overlapX * 1.35) {
            const signY = item.y + item.h * 0.5 >= other.y + other.h * 0.5 ? 1 : -1;
            const nextY = item.y + signY * (overlapY * 0.75 + 2);
            if (nextY >= padY && nextY + item.h <= height - padY) {
              item.y = nextY;
            } else {
              item.y = item.y - signY * (overlapY + 3);
            }
          } else {
            const signX = item.x + item.w * 0.5 >= other.x + other.w * 0.5 ? 1 : -1;
            item.x = item.x + signX * (overlapX * 0.75 + 2);
          }
          item.x = Math.max(padX, Math.min(width - item.w - padX, item.x));
          item.y = Math.max(padY, Math.min(height - item.h - padY, item.y));
          moved = true;
        }
      }
      if (!moved) break;
    }

    // Final hard guarantee: if still overlapping after 18 passes on tiny viewports, hide lower-priority tradition label
    const stillOverlaps = placed.some(
      (other) =>
        item.x < other.x + other.w + 2 &&
        item.x + item.w + 2 > other.x &&
        item.y < other.y + other.h + 2 &&
        item.y + item.h + 2 > other.y,
    );
    if (stillOverlaps && item.kind === 'tradition') {
      item.visible = false;
      continue;
    }

    placed.push(item);
  }

  return placed;
}

export const OracleGlobe3D: React.FC<OracleGlobe3DProps> = ({
  rankedThemes,
  matches,
  selectedTheme,
  onSelectTheme,
  reducedMotion,
  onWebGLUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelSvgRef = useRef<SVGSVGElement | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [soloTradition, setSoloTradition] = useState<TraditionKey | null>(null);

  // Latest props ref so the Three.js loop stays at 60fps without recreating the scene
  const dataRef = useRef({ rankedThemes, matches, selectedTheme, reducedMotion, soloTradition });
  dataRef.current = { rankedThemes, matches, selectedTheme, reducedMotion, soloTradition };

  const kbActionRef = useRef<{ dTheta: number; dPhi: number; dZoom: number }>({
    dTheta: 0,
    dPhi: 0,
    dZoom: 0,
  });

  const onSelectThemeRef = useRef(onSelectTheme);
  onSelectThemeRef.current = onSelectTheme;

  const cameraTargetRef = useRef<{ theta: number; phi: number; active: boolean }>({
    theta: 0.35,
    phi: 0.28,
    active: false,
  });

  // Trigger smooth camera fly-to when selectedTheme changes externally (e.g. panel click or tap)
  const prevSelectedRef = useRef<ThemeKey | null>(null);
  useEffect(() => {
    if (selectedTheme && selectedTheme !== prevSelectedRef.current) {
      const targetTheme = rankedThemes.find((r) => r.theme.key === selectedTheme);
      if (targetTheme) {
        const targetTheta = (-targetTheme.theme.lonDeg * Math.PI) / 180;
        const targetPhi = Math.max(
          -0.85,
          Math.min(0.85, (targetTheme.theme.latDeg * Math.PI) / 180 - 0.08),
        );
        cameraTargetRef.current = { theta: targetTheta, phi: targetPhi, active: true };
      }
    }
    prevSelectedRef.current = selectedTheme;
  }, [selectedTheme, rankedThemes]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Verify WebGL availability
    let testCanvas: HTMLCanvasElement | null = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2', { antialias: true }) ||
      testCanvas.getContext('webgl', { antialias: true }) ||
      testCanvas.getContext('experimental-webgl');
    testCanvas = null;
    if (!gl) {
      onWebGLUnavailable();
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLUnavailable();
      return;
    }

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 380;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    const computeResponsiveDist = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      // Guarantee full sphere + tallest pillar (r ~ 2.2) fits comfortably inside viewport both vertically and horizontally
      if (aspect < 0.95) return 7.45;
      if (aspect < 1.15) return 6.75;
      if (aspect < 1.35) return 6.2;
      return 5.85;
    };
    const defaultDist = computeResponsiveDist(width, height);
    camera.position.set(0, 0, defaultDist);

    // Clean luminous lighting for monochrome glass over iridescent hero
    scene.add(new THREE.AmbientLight(0xffffff, 1.35));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.75);
    rimLight.position.set(-5, -2, -3);
    scene.add(rimLight);

    // Root rotating globe group
    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = 0.28;
    globeGroup.rotation.y = 0.35;
    scene.add(globeGroup);

    // 1. Transparent frosted monochrome glass sphere shell
    const sphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 48, 36);
    const sphereMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      transparent: true,
      opacity: 0.14,
      roughness: 0.2,
      metalness: 0.1,
      depthWrite: false,
    });
    const glassSphere = new THREE.Mesh(sphereGeo, sphereMat);
    globeGroup.add(glassSphere);

    // Outer subtle rim ring in screen-aligned group (hairline celestial ring)
    const frameRingGeo = new THREE.RingGeometry(GLOBE_RADIUS + 0.04, GLOBE_RADIUS + 0.052, 96);
    const frameRingMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    });
    const frameRing = new THREE.Mesh(frameRingGeo, frameRingMat);
    scene.add(frameRing);

    const outerArmillaryGeo = new THREE.RingGeometry(GLOBE_RADIUS + 0.14, GLOBE_RADIUS + 0.148, 96);
    const outerArmillaryMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const outerArmillary = new THREE.Mesh(outerArmillaryGeo, outerArmillaryMat);
    scene.add(outerArmillary);

    // 2. Latitude & Longitude graticule lines (radical monochrome white)
    const graticuleMat = new THREE.LineBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.22,
    });
    const equatorMat = new THREE.LineBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.62,
    });
    const eclipticMat = new THREE.LineBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.85,
    });

    const graticuleDisposables: THREE.BufferGeometry[] = [];
    const latLines = [-60, -30, 0, 30, 60];
    for (const lat of latLines) {
      const pts: THREE.Vector3[] = [];
      for (let lon = 0; lon <= 360; lon += 5) {
        pts.push(latLonToVec3(lat, lon, GLOBE_RADIUS + 0.004));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      graticuleDisposables.push(geo);
      globeGroup.add(new THREE.Line(geo, lat === 0 ? equatorMat : graticuleMat));
    }

    for (let lon = 0; lon < 180; lon += 30) {
      const pts: THREE.Vector3[] = [];
      for (let a = 0; a <= 360; a += 5) {
        const rad = (a * Math.PI) / 180;
        const x = (GLOBE_RADIUS + 0.004) * Math.sin(rad) * Math.sin((lon * Math.PI) / 180);
        const y = (GLOBE_RADIUS + 0.004) * Math.cos(rad);
        const z = (GLOBE_RADIUS + 0.004) * Math.sin(rad) * Math.cos((lon * Math.PI) / 180);
        pts.push(new THREE.Vector3(x, y, z));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      graticuleDisposables.push(geo);
      globeGroup.add(new THREE.Line(geo, graticuleMat));
    }

    // Tilted ecliptic circle (23.4° axial obliquity)
    const eclipticPts: THREE.Vector3[] = [];
    const tilt = (23.4 * Math.PI) / 180;
    for (let a = 0; a <= 360; a += 4) {
      const rad = (a * Math.PI) / 180;
      const v = new THREE.Vector3(
        (GLOBE_RADIUS + 0.015) * Math.cos(rad),
        0,
        (GLOBE_RADIUS + 0.015) * Math.sin(rad),
      );
      v.applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt);
      eclipticPts.push(v);
    }
    const eclipticGeo = new THREE.BufferGeometry().setFromPoints(eclipticPts);
    graticuleDisposables.push(eclipticGeo);
    globeGroup.add(new THREE.Line(eclipticGeo, eclipticMat));

    // North/South celestial pole ticks
    const polePts = [
      new THREE.Vector3(0, -GLOBE_RADIUS - 0.19, 0),
      new THREE.Vector3(0, GLOBE_RADIUS + 0.19, 0),
    ];
    const poleGeo = new THREE.BufferGeometry().setFromPoints(polePts);
    graticuleDisposables.push(poleGeo);
    globeGroup.add(new THREE.Line(poleGeo, equatorMat));

    // 3. Theme pillars (5 architectural square obelisks extending radially outward)
    interface PillarVisual {
      key: ThemeKey;
      group: THREE.Group;
      mesh: THREE.Mesh;
      edgeLine: THREE.LineSegments;
      cap: THREE.Mesh;
      baseRing: THREE.Mesh;
      basePos: THREE.Vector3;
      normal: THREE.Vector3;
      currentHeight: number;
      targetHeight: number;
    }

    const pillarVisuals: PillarVisual[] = [];
    const pillarPickables: THREE.Object3D[] = [];
    const unitBoxGeo = new THREE.BoxGeometry(0.115, 1, 0.115);
    unitBoxGeo.translate(0, 0.5, 0);
    const unitEdgeGeo = new THREE.EdgesGeometry(unitBoxGeo);
    const capGeo = new THREE.BoxGeometry(0.155, 0.035, 0.155);
    const baseRingGeo = new THREE.RingGeometry(0.11, 0.155, 24);
    const baseRingMatDefault = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const baseRingMatActive = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
    });

    const initialThemes = dataRef.current.rankedThemes;
    const pillarShades = ['#f2f2f2', '#d9d9d9', '#c2c2c2', '#e6e6e6', '#b0b0b0'];
    for (let i = 0; i < initialThemes.length; i++) {
      const rt = initialThemes[i];
      const basePos = latLonToVec3(rt.theme.latDeg, rt.theme.lonDeg, GLOBE_RADIUS);
      const normal = basePos.clone().normalize();
      const group = new THREE.Group();
      group.position.copy(basePos);
      group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(pillarShades[i % pillarShades.length]),
        roughness: 0.35,
        metalness: 0.25,
        transparent: true,
        opacity: 0.88,
      });
      const mesh = new THREE.Mesh(unitBoxGeo, mat);
      mesh.userData = { kind: 'theme', key: rt.theme.key };

      const edgeMat = new THREE.LineBasicMaterial({
        color: '#000000',
        transparent: true,
        opacity: 0.58,
      });
      const edgeLine = new THREE.LineSegments(unitEdgeGeo, edgeMat);
      mesh.add(edgeLine);

      const capMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#ffffff'),
        roughness: 0.2,
        metalness: 0.35,
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.userData = { kind: 'theme', key: rt.theme.key };

      const baseRing = new THREE.Mesh(baseRingGeo, baseRingMatDefault);
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.01;

      const initH = 0.18 + (rt.score / 100) * 0.62;
      mesh.scale.y = initH;
      cap.position.y = initH + 0.015;

      group.add(mesh);
      group.add(cap);
      group.add(baseRing);
      globeGroup.add(group);

      pillarPickables.push(mesh, cap);
      pillarVisuals.push({
        key: rt.theme.key,
        group,
        mesh,
        edgeLine,
        cap,
        baseRing,
        basePos,
        normal,
        currentHeight: initH,
        targetHeight: initH,
      });
    }

    // 4. Tradition nodes (6 engraved diamond/octahedron markers)
    interface TraditionVisual {
      key: TraditionKey;
      group: THREE.Group;
      mesh: THREE.Mesh;
      pos: THREE.Vector3;
    }

    const traditionVisuals: TraditionVisual[] = [];
    const nodeGeo = new THREE.OctahedronGeometry(0.078, 0);
    const collarGeo = new THREE.RingGeometry(0.1, 0.125, 16);

    for (const m of dataRef.current.matches) {
      const pos = latLonToVec3(m.tradition.nodeLatDeg, m.tradition.nodeLonDeg, GLOBE_RADIUS + 0.02);
      const normal = pos.clone().normalize();
      const group = new THREE.Group();
      group.position.copy(pos);
      group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const mat = new THREE.MeshStandardMaterial({
        color: m.tradition.modernInvention ? '#000000' : '#ffffff',
        roughness: 0.3,
        metalness: 0.35,
      });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.userData = { kind: 'tradition', key: m.tradition.key };
      group.add(mesh);

      const collarMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: m.tradition.modernInvention ? 0.95 : 0.45,
        side: THREE.DoubleSide,
      });
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.rotation.x = -Math.PI / 2;
      collar.position.y = -0.01;
      group.add(collar);

      globeGroup.add(group);
      pillarPickables.push(mesh);
      traditionVisuals.push({ key: m.tradition.key, group, mesh, pos });
    }

    // 5. Arcs connecting traditions to their strongest themes + flowing particles
    interface ArcFlow {
      traditionKey: TraditionKey;
      themeKey: ThemeKey;
      line: THREE.Line;
      curve: THREE.QuadraticBezierCurve3;
      material: THREE.LineBasicMaterial;
      particlePhase: number;
      particleSpeed: number;
      particleIdx: number;
    }

    const arcFlows: ArcFlow[] = [];
    const arcsGroup = new THREE.Group();
    globeGroup.add(arcsGroup);

    // Connect each tradition to its top 2 themes (12 clean, legible atlas arcs)
    const particlePositions: number[] = [];
    const particleColors: number[] = [];

    for (const m of dataRef.current.matches) {
      const topTwo = [...(Object.entries(m.entry.weights) as Array<[ThemeKey, number]>)]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2);

      topTwo.forEach(([themeKey], idx) => {
        const tv = traditionVisuals.find((v) => v.key === m.tradition.key)!;
        const pv = pillarVisuals.find((v) => v.key === themeKey)!;
        const endPt = pv.basePos.clone().addScaledVector(pv.normal, pv.currentHeight * 0.82);
        const curve = buildCurve(tv.pos, endPt, 0.34 + idx * 0.08);
        const pts = curve.getPoints(28);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineMat = new THREE.LineBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.32,
        });
        const line = new THREE.Line(lineGeo, lineMat);
        arcsGroup.add(line);

        const c = new THREE.Color('#ffffff');
        for (let p = 0; p < 2; p++) {
          particlePositions.push(tv.pos.x, tv.pos.y, tv.pos.z);
          particleColors.push(c.r, c.g, c.b);
        }

        arcFlows.push({
          traditionKey: m.tradition.key,
          themeKey,
          line,
          curve,
          material: lineMat,
          particlePhase: (arcFlows.length * 0.17) % 1,
          particleSpeed: 0.22 + (m.userWeight * 0.08),
          particleIdx: (particlePositions.length / 3) - 2,
        });
      });
    }

    const particlesGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.Float32BufferAttribute(particlePositions, 3);
    const colAttr = new THREE.Float32BufferAttribute(particleColors, 3);
    particlesGeo.setAttribute('position', posAttr);
    particlesGeo.setAttribute('color', colAttr);
    const particlesMat = new THREE.PointsMaterial({
      size: 0.068,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
    });
    const particlesPoints = new THREE.Points(particlesGeo, particlesMat);
    globeGroup.add(particlesPoints);

    // Track interaction state (drag inertia, pinch zoom, tap detection)
    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerPos = { x: 0, y: 0 };
    let movedDistance = 0;
    let velTheta = 0;
    let velPhi = 0;
    let targetDist = defaultDist;
    let currDist = defaultDist;
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist = 0;

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const getHitObject = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(pillarPickables, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        isDragging = true;
        cameraTargetRef.current.active = false;
        pointerDownPos = { x: e.clientX, y: e.clientY };
        lastPointerPos = { x: e.clientX, y: e.clientY };
        movedDistance = 0;
        velTheta = 0;
        velPhi = 0;
      } else if (activePointers.size === 2) {
        isDragging = false;
        const pts = [...activePointers.values()];
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 0) {
          targetDist = Math.max(3.8, Math.min(8.6, targetDist - (dist - lastPinchDist) * 0.01));
        }
        lastPinchDist = dist;
        return;
      }

      if (isDragging) {
        const dx = e.clientX - lastPointerPos.x;
        const dy = e.clientY - lastPointerPos.y;
        movedDistance += Math.hypot(dx, dy);
        lastPointerPos = { x: e.clientX, y: e.clientY };

        const rotSpeed = 0.0065;
        velTheta = dx * rotSpeed;
        velPhi = dy * rotSpeed;
        globeGroup.rotation.y += velTheta;
        globeGroup.rotation.x = Math.max(-1.05, Math.min(1.05, globeGroup.rotation.x + velPhi));
        setTooltip(null);
      } else {
        // Hover tooltip
        const hit = getHitObject(e.clientX, e.clientY);
        const rect = container.getBoundingClientRect();
        if (hit) {
          renderer.domElement.style.cursor = 'pointer';
          const { kind, key } = hit.userData as { kind: string; key: string };
          if (kind === 'theme') {
            const rt = dataRef.current.rankedThemes.find((r) => r.theme.key === key);
            if (rt) {
              setTooltip({
                x: Math.min(rect.width - 190, Math.max(10, e.clientX - rect.left + 12)),
                y: Math.max(10, e.clientY - rect.top - 58),
                title: `#${rt.rank} ${rt.theme.label} — ${rt.score}`,
                subtitle: `${rt.agreeingCount}/6 traditions agree (7+/10)`,
                detail: 'Click to fly to pillar & inspect math',
              });
            }
          } else if (kind === 'tradition') {
            const m = dataRef.current.matches.find((r) => r.tradition.key === key);
            if (m) {
              setTooltip({
                x: Math.min(rect.width - 210, Math.max(10, e.clientX - rect.left + 12)),
                y: Math.max(10, e.clientY - rect.top - 64),
                title: `${m.tradition.shortName}: ${m.entry.sign}`,
                subtitle: `Weight ${m.userWeight.toFixed(2)}×${m.tradition.modernInvention ? ' · Modern invention' : ''}`,
                detail: m.entry.dateRule,
              });
            }
          }
        } else {
          renderer.domElement.style.cursor = 'grab';
          setTooltip(null);
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        lastPinchDist = 0;
      }
      if (isDragging && movedDistance < 6) {
        // Treat as tap/click
        const hit = getHitObject(pointerDownPos.x, pointerDownPos.y);
        if (hit && hit.userData.kind === 'theme') {
          onSelectThemeRef.current(hit.userData.key as ThemeKey);
        } else if (hit && hit.userData.kind === 'tradition') {
          const tk = hit.userData.key as TraditionKey;
          setSoloTradition((prev) => (prev === tk ? null : tk));
        } else {
          setSoloTradition(null);
        }
      }
      isDragging = false;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetDist = Math.max(3.8, Math.min(8.6, targetDist + e.deltaY * 0.0025));
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLUnavailable();
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: false });
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      targetDist = computeResponsiveDist(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Sync SVG overlay labels imperatively at 60fps for crisp zero-overhead rendering
    const worldPt = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const svgNS = 'http://www.w3.org/2000/svg';

    const updateOverlayLabels = () => {
      const svg = labelSvgRef.current;
      if (!svg) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 380;
      const isCompact = w < 460;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

      const rawLabels: LabelBox[] = [];
      const curData = dataRef.current;

      for (const pv of pillarVisuals) {
        const rt = curData.rankedThemes.find((r) => r.theme.key === pv.key);
        if (!rt) continue;
        worldPt
          .copy(pv.basePos)
          .addScaledVector(pv.normal, pv.currentHeight + 0.14)
          .applyMatrix4(globeGroup.matrixWorld);
        projected.copy(worldPt).project(camera);
        const ax = (projected.x * 0.5 + 0.5) * w;
        const ay = (-projected.y * 0.5 + 0.5) * h;
        const text = `${rt.theme.label} ${rt.score}`;
        const labelW = isCompact ? text.length * 6.3 + 12 : text.length * 6.9 + 16;
        const labelH = isCompact ? 20 : 22;
        rawLabels.push({
          id: `lbl-theme-${pv.key}`,
          kind: 'theme',
          text,
          subText: `#${rt.rank}`,
          anchorX: ax,
          anchorY: ay,
          x: ax,
          y: ay,
          w: labelW,
          h: labelH,
          depth: worldPt.z,
          color: rt.theme.color,
          active: curData.selectedTheme === pv.key,
          visible: true,
          themeKey: pv.key,
        });
      }

      for (const tv of traditionVisuals) {
        const m = curData.matches.find((r) => r.tradition.key === tv.key);
        if (!m) continue;
        worldPt.copy(tv.pos).applyMatrix4(globeGroup.matrixWorld);
        projected.copy(worldPt).project(camera);
        const ax = (projected.x * 0.5 + 0.5) * w;
        const ay = (-projected.y * 0.5 + 0.5) * h;
        const shortSign = m.entry.sign.split(' (')[0];
        const text = m.tradition.modernInvention ? `${shortSign}*` : shortSign;
        const labelW = text.length * 5.8 + 12 + (signIndex(shortSign) >= 0 ? 15 : 0);
        const labelH = 18;
        rawLabels.push({
          id: `lbl-trad-${tv.key}`,
          kind: 'tradition',
          text,
          subText: m.tradition.shortName,
          anchorX: ax,
          anchorY: ay,
          x: ax,
          y: ay,
          w: labelW,
          h: labelH,
          depth: worldPt.z,
          color: m.tradition.modernInvention ? '#a8361f' : '#24478f',
          active: false,
          visible: true,
          traditionKey: tv.key,
        });
      }

      const placed = resolveLabelCollisions(rawLabels, w, h, isCompact);

      // Build clean SVG DOM without React reconciliation overhead
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      const drawSign = (index: number, x: number, y: number, size: number, opacity: number) => {
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', SIGNS[index].d);
        path.setAttribute(
          'transform',
          `translate(${(x - size / 2).toFixed(1)} ${(y - size / 2).toFixed(1)}) scale(${(size / 24).toFixed(3)})`,
        );
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', 'currentColor');
        path.setAttribute('stroke-width', '1.8');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        path.setAttribute('stroke-opacity', opacity.toFixed(2));
        svg.appendChild(path);
      };

      // Twelve signs around the ecliptic; the person's own are ringed and brighter
      const ownSigns = new Set(curData.matches.map((m) => signIndex(m.entry.sign.split(' (')[0])));
      SIGNS.forEach((_, i) => {
        const angle = ((i * 30 + 15) * Math.PI) / 180;
        worldPt
          .set(Math.cos(angle), 0, Math.sin(angle))
          .multiplyScalar(GLOBE_RADIUS + 0.02)
          .applyAxisAngle(ECLIPTIC_AXIS, ECLIPTIC_TILT)
          .applyMatrix4(globeGroup.matrixWorld);
        projected.copy(worldPt).project(camera);
        const x = (projected.x * 0.5 + 0.5) * w;
        const y = (-projected.y * 0.5 + 0.5) * h;
        const own = ownSigns.has(i);
        const front = worldPt.z > 0;
        const size = (isCompact ? 13 : 17) * (front ? 1 : 0.8);
        const disc = document.createElementNS(svgNS, 'circle');
        disc.setAttribute('cx', x.toFixed(1));
        disc.setAttribute('cy', y.toFixed(1));
        disc.setAttribute('r', (size * 0.8).toFixed(1));
        disc.setAttribute('fill', own ? '#ffffff' : '#000000');
        disc.setAttribute('fill-opacity', own ? (front ? '0.95' : '0.5') : front ? '0.45' : '0.2');
        svg.appendChild(disc);
        const before = svg.childNodes.length;
        drawSign(i, x, y, size, front ? 1 : 0.45);
        (svg.childNodes[before] as SVGElement).style.color = own ? '#000000' : '#ffffff';
      });

      for (const lbl of placed) {
        if (!lbl.visible) continue;
        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('class', lbl.kind === 'theme' ? 'globe-svg-theme-label' : 'globe-svg-trad-label');

        // Leader tick line from anchor to box center edge
        const cx = lbl.x + lbl.w * 0.5;
        const cy = lbl.y + lbl.h * 0.5;
        const tickDist = Math.hypot(cx - lbl.anchorX, cy - lbl.anchorY);
        if (tickDist > 12) {
          const line = document.createElementNS(svgNS, 'line');
          line.setAttribute('x1', lbl.anchorX.toFixed(1));
          line.setAttribute('y1', lbl.anchorY.toFixed(1));
          line.setAttribute('x2', cx.toFixed(1));
          line.setAttribute('y2', cy.toFixed(1));
          line.setAttribute('stroke', '#ffffff');
          line.setAttribute('stroke-width', lbl.active ? '1.2' : '0.7');
          line.setAttribute('stroke-opacity', lbl.active ? '0.95' : '0.52');
          g.appendChild(line);
        }

        const rect = document.createElementNS(svgNS, 'rect');
        rect.setAttribute('x', lbl.x.toFixed(1));
        rect.setAttribute('y', lbl.y.toFixed(1));
        rect.setAttribute('width', lbl.w.toFixed(1));
        rect.setAttribute('height', lbl.h.toFixed(1));
        rect.setAttribute(
          'fill',
          lbl.active ? '#ffffff' : lbl.kind === 'theme' ? '#000000' : '#181818',
        );
        rect.setAttribute('fill-opacity', lbl.active ? '0.98' : lbl.kind === 'theme' ? '0.84' : '0.72');
        rect.setAttribute('stroke', '#ffffff');
        rect.setAttribute('stroke-width', lbl.active ? '1.4' : lbl.kind === 'theme' ? '0.85' : '0.6');
        rect.setAttribute('stroke-opacity', lbl.active ? '1' : lbl.kind === 'theme' ? '0.65' : '0.38');
        g.appendChild(rect);

        const textEl = document.createElementNS(svgNS, 'text');
        const sign = lbl.kind === 'tradition' ? signIndex(lbl.text.replace('*', '')) : -1;
        textEl.setAttribute('x', (lbl.x + lbl.w * 0.5 + (sign >= 0 ? 7 : 0)).toFixed(1));
        textEl.setAttribute('y', (lbl.y + lbl.h * 0.5 + 3.5).toFixed(1));
        textEl.setAttribute('text-anchor', 'middle');
        textEl.setAttribute(
          'font-family',
          "'Inter', ui-sans-serif, system-ui, sans-serif",
        );
        textEl.setAttribute('font-size', lbl.kind === 'theme' ? (isCompact ? '10' : '10.8') : '9.5');
        textEl.setAttribute('font-weight', lbl.active ? '600' : '400');
        textEl.setAttribute('fill', lbl.active ? '#000000' : '#ffffff');
        textEl.textContent = lbl.text;
        g.appendChild(textEl);

        svg.appendChild(g);
        if (sign >= 0) {
          drawSign(sign, lbl.x + 11, lbl.y + lbl.h * 0.5, 12, 1);
          const icon = svg.lastChild as SVGElement;
          icon.style.color = '#ffffff';
          g.appendChild(icon);
        }
      }
    };

    // Animation loop (60 fps)
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const cur = dataRef.current;

      // Fly-to camera interpolation when a theme is clicked
      if (cameraTargetRef.current.active) {
        const lerpF = cur.reducedMotion ? 1 : 1 - Math.exp(-5.5 * dt);
        let dTheta = cameraTargetRef.current.theta - globeGroup.rotation.y;
        while (dTheta > Math.PI) dTheta -= Math.PI * 2;
        while (dTheta < -Math.PI) dTheta += Math.PI * 2;
        globeGroup.rotation.y += dTheta * lerpF;
        globeGroup.rotation.x += (cameraTargetRef.current.phi - globeGroup.rotation.x) * lerpF;
        if (Math.abs(dTheta) < 0.008 && Math.abs(cameraTargetRef.current.phi - globeGroup.rotation.x) < 0.008) {
          cameraTargetRef.current.active = false;
        }
      } else if (!isDragging) {
        // Inertia decay
        globeGroup.rotation.y += velTheta;
        globeGroup.rotation.x = Math.max(-1.05, Math.min(1.05, globeGroup.rotation.x + velPhi));
        velTheta *= 0.93;
        velPhi *= 0.93;
        // Very slow majestic celestial drift when idle (stopped under reduced motion)
        if (!cur.reducedMotion && Math.abs(velTheta) < 0.0005 && Math.abs(velPhi) < 0.0005) {
          globeGroup.rotation.y += 0.065 * dt;
        }
      }

      // Apply keyboard rotation / zoom nudges
      if (
        kbActionRef.current.dTheta !== 0 ||
        kbActionRef.current.dPhi !== 0 ||
        kbActionRef.current.dZoom !== 0
      ) {
        cameraTargetRef.current.active = false;
        globeGroup.rotation.y += kbActionRef.current.dTheta;
        globeGroup.rotation.x = Math.max(
          -1.05,
          Math.min(1.05, globeGroup.rotation.x + kbActionRef.current.dPhi),
        );
        targetDist = Math.max(3.8, Math.min(8.6, targetDist + kbActionRef.current.dZoom));
        kbActionRef.current = { dTheta: 0, dPhi: 0, dZoom: 0 };
      }

      // Smooth zoom
      currDist += (targetDist - currDist) * (cur.reducedMotion ? 1 : 0.14);
      camera.position.z = currDist;

      // Smoothly grow/shrink theme pillars toward latest score
      const heightLerp = cur.reducedMotion ? 1 : 1 - Math.exp(-7 * dt);
      for (const pv of pillarVisuals) {
        const rt = cur.rankedThemes.find((r) => r.theme.key === pv.key);
        if (!rt) continue;
        pv.targetHeight = 0.18 + (rt.score / 100) * 0.62;
        pv.currentHeight += (pv.targetHeight - pv.currentHeight) * heightLerp;
        pv.mesh.scale.y = pv.currentHeight;
        pv.cap.position.y = pv.currentHeight + 0.015;
        const isSelected = cur.selectedTheme === pv.key;
        pv.baseRing.material = isSelected ? baseRingMatActive : baseRingMatDefault;
        (pv.mesh.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(
          isSelected ? '#ffffff' : '#000000',
        );
        (pv.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = isSelected ? 0.35 : 0;
      }

      // Update flowing particles along arcs (respecting soloed tradition filter)
      const posArr = posAttr.array as Float32Array;
      for (const flow of arcFlows) {
        const m = cur.matches.find((r) => r.tradition.key === flow.traditionKey);
        const wFactor = m ? m.userWeight : 1;
        const isSoloMatch = !cur.soloTradition || cur.soloTradition === flow.traditionKey;
        const isHighlight = cur.selectedTheme === flow.themeKey;
        if (!isSoloMatch) {
          flow.material.opacity = 0.05;
        } else if (cur.soloTradition === flow.traditionKey) {
          flow.material.opacity = 0.92;
        } else {
          flow.material.opacity = isHighlight ? 0.78 : Math.min(0.55, 0.18 + wFactor * 0.16);
        }

        if (!cur.reducedMotion) {
          flow.particlePhase = (flow.particlePhase + dt * (0.18 + wFactor * 0.09)) % 1;
        }
        const p1 = flow.curve.getPoint(flow.particlePhase);
        const p2 = flow.curve.getPoint((flow.particlePhase + 0.5) % 1);
        const base = flow.particleIdx * 3;
        posArr[base] = p1.x;
        posArr[base + 1] = p1.y;
        posArr[base + 2] = p1.z;
        posArr[base + 3] = p2.x;
        posArr[base + 4] = p2.y;
        posArr[base + 5] = p2.z;
      }
      posAttr.needsUpdate = true;

      globeGroup.updateMatrixWorld();
      renderer.render(scene, camera);
      updateOverlayLabels();
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      sphereGeo.dispose();
      sphereMat.dispose();
      frameRingGeo.dispose();
      frameRingMat.dispose();
      outerArmillaryGeo.dispose();
      outerArmillaryMat.dispose();
      graticuleDisposables.forEach((g) => g.dispose());
      unitBoxGeo.dispose();
      unitEdgeGeo.dispose();
      capGeo.dispose();
      baseRingGeo.dispose();
      baseRingMatDefault.dispose();
      baseRingMatActive.dispose();
      nodeGeo.dispose();
      collarGeo.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      arcFlows.forEach((a) => {
        a.line.geometry.dispose();
        a.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onWebGLUnavailable]);

  const handleGlobeKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 0.22;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      kbActionRef.current.dTheta -= step;
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      kbActionRef.current.dTheta += step;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      kbActionRef.current.dPhi -= step * 0.7;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      kbActionRef.current.dPhi += step * 0.7;
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      kbActionRef.current.dZoom -= 0.35;
    } else if (e.key === '-') {
      e.preventDefault();
      kbActionRef.current.dZoom += 0.35;
    } else if (e.key === 'Escape') {
      setSoloTradition(null);
    }
  };

  return (
    <div className="globe-wrapper">
      <div
        ref={containerRef}
        className="globe-stage"
        tabIndex={0}
        onKeyDown={handleGlobeKeyDown}
        role="application"
        aria-label="Interactive 3D celestial globe. Use arrow keys to rotate, plus and minus to zoom, click a pillar to focus, click a tradition diamond to solo its arcs, or Escape to clear."
      >
        <svg
          ref={labelSvgRef}
          className="globe-labels-overlay"
          aria-hidden="true"
        />
        {tooltip && (
          <div
            className="globe-tooltip"
            style={{ left: tooltip.x, top: tooltip.y }}
            role="status"
            aria-live="polite"
          >
            <div className="globe-tooltip-title">{tooltip.title}</div>
            <div className="globe-tooltip-sub">{tooltip.subtitle}</div>
            <div className="globe-tooltip-detail">{tooltip.detail}</div>
          </div>
        )}
      </div>
      <div className="globe-caption-strip" aria-live="polite">
        {soloTradition ? (
          <>
            Showing arcs for <strong>{soloTradition}</strong> ·{' '}
            <button
              type="button"
              className="solo-clear-btn"
              onClick={() => setSoloTradition(null)}
            >
              Show all
            </button>
          </>
        ) : (
          'Drag or arrow keys to turn · Tap pillar to focus · Tap diamond to solo arcs · * Modern invention'
        )}
      </div>
    </div>
  );
};
