// Cuts a sheet of clouds on a transparent background into one webp per cloud.
// Usage: node tools/process-clouds.mjs <sheet.png> <outDir> <prefix> [mergeGap]
// Pieces closer than mergeGap px (a cloud and its detached wisp) are kept together.
import sharp from "sharp";

const [src, outDir, prefix, gapArg] = process.argv.slice(2);
const GAP = Number(gapArg ?? 0);
const SOLID = 24; // alpha that counts as part of a cloud
const FAINT = 10; // below this is invisible noise left by the generator

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const label = new Int32Array(W * H);
const boxes = [];
for (let s = 0; s < W * H; s++) {
  if (label[s] || data[s * 4 + 3] < SOLID) continue;
  const id = boxes.length + 1;
  const box = { ids: [id], x0: W, y0: H, x1: 0, y1: 0, n: 0 };
  const stack = [s];
  label[s] = id;
  while (stack.length) {
    const p = stack.pop();
    const x = p % W;
    const y = (p / W) | 0;
    box.n++;
    box.x0 = Math.min(box.x0, x);
    box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y);
    box.y1 = Math.max(box.y1, y);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const a = x + dx;
        const b = y + dy;
        if (a < 0 || b < 0 || a >= W || b >= H) continue;
        const q = b * W + a;
        if (!label[q] && data[q * 4 + 3] >= SOLID) {
          label[q] = id;
          stack.push(q);
        }
      }
  }
  boxes.push(box);
}

const near = (a, b) => a.x0 - GAP <= b.x1 && b.x0 - GAP <= a.x1 && a.y0 - GAP <= b.y1 && b.y0 - GAP <= a.y1;
const clouds = boxes.filter((b) => b.n > 100);
for (let i = 0; GAP && i < clouds.length; i++)
  for (let j = i + 1; j < clouds.length; j++) {
    if (!near(clouds[i], clouds[j])) continue;
    const [a, b] = [clouds[i], clouds.splice(j, 1)[0]];
    Object.assign(a, { ids: [...a.ids, ...b.ids], x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) });
    j = i;
  }

const PAD = 3;
for (const [i, c] of clouds.entries()) {
  const x0 = Math.max(0, c.x0 - PAD);
  const y0 = Math.max(0, c.y0 - PAD);
  const w = Math.min(W, c.x1 + PAD + 1) - x0;
  const h = Math.min(H, c.y1 + PAD + 1) - y0;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = (y0 + y) * W + x0 + x;
      const alpha = data[p * 4 + 3];
      if (alpha < FAINT || (label[p] && !c.ids.includes(label[p]))) continue; // neighbours stay out
      data.copy(out, (y * w + x) * 4, p * 4, p * 4 + 4);
    }
  const file = `${outDir}/${prefix}${i + 1}.webp`;
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 90, alphaQuality: 100 }).toFile(file);
  console.log(file, `${w}x${h}`);
}
