import { SIGNS } from '../components/Zodiac';
import { computeSuryaLagnaChart } from '../engine/astroCalc';
import type { SkyReading } from './studioStore';

const W = 1080;
const H = 1350;
const DISPLAY = '"IM Fell English", Georgia, serif';
const BODY_COLORS: Record<string, string> = {
  sun: '#ffc365', moon: '#f3f1ea', mercury: '#a9b6c4', venus: '#f2d8b0',
  mars: '#e07a52', jupiter: '#e3bd90', saturn: '#d9c48a',
};

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(longer).width > width) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    lines.push(line);
  }
  return lines;
}

/** A signed picture of one reading: the person's sky, the words, and who read it. */
export async function drawCard(reading: Pick<SkyReading, 'name' | 'birth' | 'text'>, reader: string): Promise<Blob> {
  await document.fonts.load(`60px ${DISPLAY}`);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#060a19');
  sky.addColorStop(0.55, '#1a2f58');
  sky.addColorStop(1, '#0b1428');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (let i = 1; i < 150; i += 1) {
    ctx.globalAlpha = 0.25 + (i % 5) * 0.13;
    ctx.beginPath();
    ctx.arc(((i * 0.7548777) % 1) * W, ((i * 0.5698403) % 1) * H, 0.8 + (i % 4) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const { bodies } = computeSuryaLagnaChart(reading.birth);
  const moonSign = bodies.find((b) => b.id === 'moon')!.rashiIndex;
  ctx.save();
  ctx.translate(W / 2, 345);
  const at = (lon: number, r: number) => {
    const a = (lon * Math.PI) / 180;
    return [-r * Math.cos(a), r * Math.sin(a)] as const;
  };
  ctx.fillStyle = '#ffc365';
  ctx.beginPath();
  // Canvas angles run clockwise from the right; the dial runs anticlockwise from the left
  const from = Math.PI - (moonSign * Math.PI) / 6;
  ctx.arc(0, 0, 270, from, from - Math.PI / 6, true);
  ctx.arc(0, 0, 215, from - Math.PI / 6, from);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (const r of [270, 215]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  SIGNS.forEach((sign, i) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(...at(i * 30, 215));
    ctx.lineTo(...at(i * 30, 270));
    ctx.stroke();
    const [x, y] = at(i * 30 + 15, 242);
    ctx.save();
    ctx.translate(x - 17, y - 17);
    ctx.scale(1.42, 1.42);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = i === moonSign ? '#1c1305' : '#fff';
    ctx.stroke(new Path2D(sign.d));
    ctx.restore();
  });
  ctx.textAlign = 'center';
  bodies.filter((b) => BODY_COLORS[b.id]).forEach((b, i) => {
    const [x, y] = at(b.siderealLon, 70 + i * 20);
    ctx.fillStyle = BODY_COLORS[b.id];
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  let size = 76;
  const title = `${reading.name || 'A friend'}’s sky`;
  do {
    ctx.font = `400 ${size}px ${DISPLAY}`;
    size -= 4;
  } while (ctx.measureText(title).width > W - 140 && size > 32);
  ctx.fillText(title, W / 2, 725);
  const { year, month, day } = reading.birth;
  ctx.font = '400 28px Inter, Arial, sans-serif';
  ctx.fillStyle = '#ffc365';
  ctx.fillText(
    new Date(year, month - 1, day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    W / 2, 775,
  );

  // Shrink until the whole reading fits between the date and the signature
  ctx.fillStyle = '#fff';
  let bodySize = 38;
  let lines: string[];
  do {
    ctx.font = `400 ${bodySize}px Inter, Arial, sans-serif`;
    lines = wrap(ctx, reading.text.trim(), W - 200);
    bodySize -= 2;
  } while (lines.length * (bodySize + 2) * 1.45 > 370 && bodySize > 14);
  const step = (bodySize + 2) * 1.45;
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 845 + i * step));

  ctx.font = `400 46px ${DISPLAY}`;
  ctx.fillStyle = '#ffc365';
  ctx.fillText(`Read by ${reader}`, W / 2, H - 82);
  ctx.font = '400 22px Inter, Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Oracle Globe. For reflection and enjoyment.', W / 2, H - 40);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png');
  });
}
