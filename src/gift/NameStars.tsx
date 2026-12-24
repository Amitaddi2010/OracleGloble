import React, { useEffect, useRef } from 'react';

interface NameStarsProps {
  /** The word the stars gather into, or null to let them drift apart */
  word: string | null;
  reducedMotion: boolean;
}

/** Where the word sits, as a part of the screen height. Higher on short phones, clear of the text. */
const wordY = (height: number) => height * (height < 700 ? 0.21 : 0.34);

interface Star { x: number; y: number; hx: number; hy: number; tx: number; ty: number; size: number; phase: number }

const FONT = '"IM Fell English", "Nirmala UI", "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif';

/** Sets the font so the word fits the upper part of the screen. */
function setWordFont(ctx: CanvasRenderingContext2D, word: string, width: number, height: number) {
  ctx.font = `400 200px ${FONT}`;
  const size = Math.min((200 * Math.min(width * 0.86, 900)) / ctx.measureText(word).width, height * 0.3);
  ctx.font = `400 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

/** Points spread evenly over the shape of the word. */
function wordPoints(word: string, width: number, height: number, count: number): Array<[number, number]> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  setWordFont(ctx, word, width, height);
  ctx.fillText(word, width / 2, wordY(height));
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const isInside = (x: number, y: number) => pixels[(Math.round(y) * width + Math.round(x)) * 4 + 3] > 128;
  let area = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 128) area += 1;
  if (!area) return [];
  // One star per cell, nudged a little, keeps every stroke readable without looking like a grid
  const gap = Math.sqrt(area / count);
  const points: Array<[number, number]> = [];
  let n = 0;
  for (let y = gap; y < height - gap; y += gap) {
    for (let x = gap; x < width - gap; x += gap) {
      if (!isInside(x, y)) continue;
      n += 1;
      points.push([x + (((n * 0.7548777) % 1) - 0.5) * gap * 0.7, y + (((n * 0.5698403) % 1) - 0.5) * gap * 0.7]);
    }
  }
  return points;
}

/** The word as one soft shape, so overlapping letters never show their joins. */
function wordGlow(word: string, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    setWordFont(ctx, word, width, height);
    ctx.filter = 'blur(5px)';
    ctx.fillStyle = '#ffc365';
    ctx.fillText(word, width / 2, wordY(height));
  }
  return canvas;
}

export const NameStars: React.FC<NameStarsProps> = ({ word, reducedMotion }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    let glow: HTMLCanvasElement | null = null;

    const layout = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = width < 600 ? 1300 : 2200;
      if (starsRef.current.length !== count) {
        starsRef.current = Array.from({ length: count }, (_, i) => {
          const hx = ((i + 1) * 0.7548777) % 1;
          const hy = ((i + 1) * 0.5698403) % 1;
          return { x: hx * width, y: hy * height, hx, hy, tx: 0, ty: 0, size: 0.55 + ((i * 7) % 10) / 11, phase: i };
        });
      }
      const points = word ? wordPoints(word, width, height, count * 0.85) : [];
      glow = word ? wordGlow(word, width, height) : null;
      starsRef.current.forEach((s, i) => {
        // Any stars left over stay in the sky around the word
        s.tx = points[i]?.[0] ?? s.hx * width;
        s.ty = points[i]?.[1] ?? s.hy * height;
      });
    };

    const began = performance.now();
    const draw = (time: number) => {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      if (glow) {
        // A faint glow in the letters comes up once the stars have gathered
        ctx.globalAlpha = reducedMotion ? 0.3 : 0.3 * Math.min(1, Math.max(0, (time - began - 1500) / 2500));
        ctx.drawImage(glow, 0, 0);
      }
      for (const s of starsRef.current) {
        const pull = reducedMotion ? 1 : 0.018 + (s.phase % 13) * 0.0022;
        s.x += (s.tx - s.x) * pull;
        s.y += (s.ty - s.y) * pull;
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time / 700 + s.phase);
        ctx.fillStyle = s.phase % 5 === 0 ? '#ffc365' : '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      layout();
      frame = requestAnimationFrame(draw);
    };
    restart();
    window.addEventListener('resize', restart);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', restart);
    };
  }, [word, reducedMotion]);

  return <canvas ref={canvasRef} className="gift-stars" aria-hidden="true" />;
};
