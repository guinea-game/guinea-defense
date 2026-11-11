// Cuts the FRONT railing out of each floor's cover band so only the stakes/merlons are
// redrawn over defenders — the wall seen through the gaps stays behind them.
//   node tools/make-covers.mjs <stage.png> <out.webp> <left,right,bottom,top> [darkThreshold]
// The band (px, y measured up from the image bottom) must start ABOVE the stake tips so
// its whole top row is background. From every non-outline pixel on that row we flood-fill
// downward through non-outline pixels; outlines are the art's thick dark strokes, so the
// fill reaches the gaps between stakes (connected to the wall above) but never enters a
// stake. Filled pixels become transparent.
import sharp from "sharp";

const [src, out, bandArg, darkArg] = process.argv.slice(2);
const [l, r, b, t] = bandArg.split(",").map(Number);
const DARK = Number(darkArg ?? 70);

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const x0 = l, x1 = r, y0 = H - t, y1 = H - b; // band in image rows (top..bottom)
const bw = x1 - x0, bh = y1 - y0;
const idx = (x, y) => (y * W + x) * 4;
const lum = (k) => 0.3 * data[k] + 0.59 * data[k + 1] + 0.11 * data[k + 2];
const isOutline = (k) => data[k + 3] > 128 && lum(k) < DARK;

const filled = new Uint8Array(bw * bh);
const stack = [];
for (let x = 0; x < bw; x++) {
  const k = idx(x0 + x, y0);
  if (!isOutline(k)) { filled[x] = 1; stack.push(x); }
}
while (stack.length) {
  const j = stack.pop();
  const x = j % bw, y = (j / bw) | 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= bw || ny >= bh) continue;
    const nj = ny * bw + nx;
    if (filled[nj]) continue;
    if (isOutline(idx(x0 + nx, y0 + ny))) continue;
    filled[nj] = 1;
    stack.push(nj);
  }
}
// Morphological opening (erode then dilate, square kernel of radius OPEN_R) on what is
// left: strips thin leftovers such as the back wall's outline strokes or a banner's
// border, which would otherwise be drawn as black lines across the defenders, while the
// solid stakes/merlons (and their own outlines) survive unchanged.
const OPEN_R = 6;
const solid = new Uint8Array(bw * bh);
for (let j = 0; j < bw * bh; j++) {
  const x = j % bw, y = (j / bw) | 0;
  solid[j] = !filled[j] && data[idx(x0 + x, y0 + y) + 3] > 128 ? 1 : 0;
}
const morph = (inp, erode) => {
  const out = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let v = erode ? 1 : 0;
    for (let dy = -OPEN_R; dy <= OPEN_R && (erode ? v : !v); dy++) for (let dx = -OPEN_R; dx <= OPEN_R; dx++) {
      const nx = x + dx, ny = y + dy;
      // Outside the band counts as solid for erosion so the band's edges don't shrink.
      const s = nx < 0 || ny < 0 || nx >= bw || ny >= bh ? (erode ? 1 : 0) : inp[ny * bw + nx];
      if (erode && !s) { v = 0; break; }
      if (!erode && s) { v = 1; break; }
    }
    out[y * bw + x] = v;
  }
  return out;
};
const keep = morph(morph(solid, true), false);
const outBuf = Buffer.alloc(bw * bh * 4);
for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
  const k = idx(x0 + x, y0 + y), o = (y * bw + x) * 4;
  outBuf[o] = data[k]; outBuf[o + 1] = data[k + 1]; outBuf[o + 2] = data[k + 2];
  outBuf[o + 3] = keep[y * bw + x] && solid[y * bw + x] ? data[k + 3] : 0;
}
await sharp(outBuf, { raw: { width: bw, height: bh, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(out);
console.log("wrote", out, `${bw}x${bh}`);
