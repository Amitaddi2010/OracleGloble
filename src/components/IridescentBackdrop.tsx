import React, { useEffect, useRef } from 'react';

interface IridescentBackdropProps {
  reducedMotion: boolean;
}

const VERT_SRC = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

// Domain-warped organic iridescent fluid:
// sage rgb(160,224,171) -> molten amber rgb(255,172,46) -> deep oxblood rgb(165,45,37)
// grounded in soft obsidian edges for high contrast beneath white typography & glass globe.
const FRAG_SRC = `
  precision mediump float;
  uniform vec2 u_res;
  uniform float u_time;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res.xy;
    float aspect = u_res.x / max(1.0, u_res.y);
    vec2 p = (uv - 0.5) * vec2(aspect * 1.15, 1.15);

    float t = u_time * 0.11;
    vec2 q = vec2(fbm(p + vec2(0.0, t * 0.6)), fbm(p + vec2(5.2, 1.3 - t * 0.45)));
    vec2 r = vec2(fbm(p + 2.4 * q + vec2(1.7, 9.2) + t * 0.35),
                  fbm(p + 2.4 * q + vec2(8.3, 2.8) - t * 0.25));
    float f = fbm(p + 2.1 * r);

    vec3 sage    = vec3(0.627, 0.878, 0.671); // rgb(160, 224, 171)
    vec3 amber   = vec3(1.000, 0.675, 0.180); // rgb(255, 172, 46)
    vec3 oxblood = vec3(0.647, 0.176, 0.145); // rgb(165, 45, 37)
    vec3 darkInk = vec3(0.055, 0.050, 0.050);

    // Smooth diagonal flow echoing liquid silk / oil on water
    float band = clamp(uv.x * 0.55 + (1.0 - uv.y) * 0.35 + (f - 0.5) * 0.95, 0.0, 1.0);
    vec3 col = mix(sage, amber, smoothstep(0.08, 0.52, band));
    col = mix(col, oxblood, smoothstep(0.45, 0.90, band));

    // Iridescent sheen highlights & organic shadow folds
    float fold = smoothstep(0.22, 0.82, r.x);
    col = mix(darkInk, col, 0.52 + 0.48 * fold);
    float sheen = smoothstep(0.62, 0.95, length(q));
    col += vec3(0.08, 0.06, 0.04) * sheen;

    // Gentle dark vignette so pure white typography & glass globe remain unmistakably legible
    float edgeDist = length((uv - vec2(0.5, 0.48)) * vec2(1.15, 1.2));
    float vignette = smoothstep(0.18, 1.08, edgeDist);
    col = mix(col * 0.72, darkInk, vignette * 0.68);
    // Subtle dark scrim top for fixed navigation bar
    col *= mix(0.66, 1.0, smoothstep(0.0, 0.25, 1.0 - uv.y));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const IridescentBackdrop: React.FC<IridescentBackdropProps> = ({ reducedMotion }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: false });
    if (!gl) return; // CSS fallback handles rendering

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(prog, 'u_res');
    const timeLoc = gl.getUniformLocation(prog, 'u_time');

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // Deliberately render shader at 0.5x DPR for silky 60fps organic softness
      const scale = 0.5;
      canvas.width = Math.max(2, Math.floor((rect.width || window.innerWidth) * scale));
      canvas.height = Math.max(2, Math.floor((rect.height || 640) * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let simTime = 3.2;
    let last = performance.now();
    let inView = true;

    const draw = (now: number) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reducedRef.current) {
        simTime += dt;
      }
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, simTime);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(draw);
    };

    const startLoop = () => {
      if (!rafId && inView) {
        last = performance.now();
        rafId = requestAnimationFrame(draw);
      }
    };

    // Pause WebGL shader loop when scrolled past the hero to save mobile GPU/battery
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) startLoop();
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);
    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      gl.deleteBuffer(buf);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <div className="iridescent-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="iridescent-canvas" />
      <div className="iridescent-scrim" />
    </div>
  );
};
