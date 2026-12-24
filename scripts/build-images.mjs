// Cuts the planets out of their black backgrounds and draws the app icons.
// Usage: node scripts/build-images.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';

mkdirSync('src/assets/sky', { recursive: true });
// Radius of each sphere in the 640 px source; null keeps everything bright (rings, glow)
const PLANETS = { sun: null, moon: 206, mercury: 190, venus: 190, mars: 222, jupiter: 190, saturn: null };

for (const [id, radius] of Object.entries(PLANETS)) {
  // The Moon photo has its own shadow. Even it out, so only the real phase shows
  const shade = id === 'moon'
    ? await sharp(`src/assets/planets/${id}.webp`).removeAlpha().gamma(1.6).modulate({ brightness: 1.25 }).blur(38).raw().toBuffer()
    : null;
  const { data, info } = await sharp(`src/assets/planets/${id}.webp`)
    .removeAlpha().gamma(1.6).modulate({ brightness: 1.25 }).raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    const lift = shade ? 150 / Math.max(26, shade[i * 3]) : 1;
    const [r, g, b] = [0, 1, 2].map((c) => Math.min(255, Math.round(data[i * 3 + c] * lift)));
    const away = Math.hypot((i % info.width) - 320, Math.floor(i / info.width) - 320);
    const alpha = radius === null
      ? Math.min(1, Math.max(0, (Math.max(r, g, b) - 14) / 60))
      : Math.min(1, Math.max(0, radius - away + 0.5));
    out.set([r, g, b, Math.round(alpha * 255)], i * 4);
  }
  const reach = radius ?? (id === 'sun' ? 230 : 268);
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left: 320 - reach, top: 320 - reach, width: reach * 2, height: reach * 2 })
    .resize(id === 'moon' ? 480 : 144)
    .webp({ quality: 82 })
    .toFile(`src/assets/sky/${id}.webp`);
}

const icon = readFileSync('public/favicon.svg');
for (const [size, name] of [[192, 'icon-192'], [512, 'icon-512'], [180, 'apple-touch-icon']]) {
  await sharp(icon, { density: 1200 }).resize(size, size).flatten({ background: '#000' }).png().toFile(`public/${name}.png`);
}
