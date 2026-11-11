// Cuts a transparent 4x2 wall-part sheet into one trimmed PNG per part.
//   node tools/extract-parts.mjs <sheet.png> <outDir> [name1,name2,...]
// Sheet order (fixed by the generation prompt): floor, battlement, gate, tower /
// turret, cannon, plinth, banner. The model paints a soft coloured halo around each
// part; pixels below HALO_ALPHA are dropped so parts tile cleanly.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const NAMES = ["floor", "battlement", "gate", "tower", "turret", "cannon", "plinth", "banner"];
const HALO_ALPHA = 150;
const MAX_EDGE = Number(process.env.MAX_EDGE ?? 512);
const [src, outDir, namesArg] = process.argv.slice(2);
const names = namesArg ? namesArg.split(",") : NAMES;
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
for (let i = 3; i < data.length; i += 4) data[i] = data[i] < HALO_ALPHA ? 0 : 255;
// Parts don't sit on an exact grid, so find them as connected blobs on a 4x
// downscaled, slightly dilated mask (so detached bits like a roof finial stay attached).
const S = 4;
const mw = Math.ceil(W / S), mh = Math.ceil(H / S);
const mask = new Uint8Array(mw * mh);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3]) mask[((y / S) | 0) * mw + ((x / S) | 0)] = 1;
const dil = new Uint8Array(mw * mh);
const R = 3;
for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
  if (!mask[y * mw + x]) continue;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const yy = y + dy, xx = x + dx;
    if (yy >= 0 && yy < mh && xx >= 0 && xx < mw) dil[yy * mw + xx] = 1;
  }
}
const label = new Int32Array(mw * mh).fill(-1);
const blobs = [];
for (let i = 0; i < mw * mh; i++) {
  if (!dil[i] || label[i] >= 0) continue;
  const id = blobs.length;
  let x0 = mw, y0 = mh, x1 = 0, y1 = 0, n = 0;
  const stack = [i];
  label[i] = id;
  while (stack.length) {
    const j = stack.pop();
    const x = j % mw, y = (j / mw) | 0;
    n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    for (const k of [j - 1, j + 1, j - mw, j + mw]) {
      if (k < 0 || k >= mw * mh || label[k] >= 0 || !dil[k]) continue;
      if ((k === j - 1 && x === 0) || (k === j + 1 && x === mw - 1)) continue;
      label[k] = id;
      stack.push(k);
    }
  }
  blobs.push({ x0, y0, x1, y1, n });
}
const big = blobs.filter((b) => b.n > mw * mh * 0.004);
// SINGLE_ROW=1: one row of parts of very different heights — order by x only.
const rowSplit = process.env.SINGLE_ROW ? Infinity : mh / 2;
big.sort((a, b) => {
  const ra = (a.y0 + a.y1) / 2 > rowSplit ? 1 : 0;
  const rb = (b.y0 + b.y1) / 2 > rowSplit ? 1 : 0;
  return ra - rb || a.x0 - b.x0;
});
if (big.length !== names.length) console.log("WARNING: found", big.length, "parts, expected", names.length);
fs.mkdirSync(outDir, { recursive: true });
for (let n = 0; n < Math.min(names.length, big.length); n++) {
  const b = big[n];
  const left = Math.max(0, (b.x0 + R) * S - S), top = Math.max(0, (b.y0 + R) * S - S);
  const right = Math.min(W, (b.x1 - R + 1) * S + S), bottom = Math.min(H, (b.y1 - R + 1) * S + S);
  const w = right - left, h = bottom - top;
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
  const out = path.join(outDir, `${names[n]}.webp`);
  await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left, top, width: w, height: h })
    .resize(Math.round(w * scale), Math.round(h * scale), { kernel: "lanczos3" })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(out);
  console.log(names[n], `${Math.round(w * scale)}x${Math.round(h * scale)}`, "aspect", (w / h).toFixed(2));
}
