// Prepares the ground piece (grass on top, dirt all the way down) that repeats sideways:
// the white above the grass becomes transparent and the left/right edges are made to join.
//   node tools/process-ground.mjs <ground.png> <out.webp>
import sharp from "sharp";

const OVERLAP = 90; // columns shared by the end and the start of the tile
const FEATHER = 4;
const WHITE = 232; // darkest channel of the backdrop

const [src, out] = process.argv.slice(2);
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const at = (x, y) => (y * W + x) * 4;

// even out the slow brightness difference between the two edges, row by row
const diff = [];
for (let y = 0; y < H; y++) {
  const d = [0, 0, 0];
  for (let x = 0; x < OVERLAP; x++) for (let c = 0; c < 3; c++) d[c] += (data[at(x, y) + c] - data[at(W - OVERLAP + x, y) + c]) / OVERLAP;
  diff.push(d);
}
const R = 12;
const smooth = diff.map((_, y) => {
  const rows = diff.slice(Math.max(0, y - R), y + R + 1);
  return [0, 1, 2].map((c) => rows.reduce((s, d) => s + d[c], 0) / rows.length);
});
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (Math.min(data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]) >= WHITE) continue;
    const k = x / (W - 1) - 0.5;
    for (let c = 0; c < 3; c++) data[at(x, y) + c] = Math.max(0, Math.min(255, Math.round(data[at(x, y) + c] + smooth[y][c] * k)));
  }

// join the edges along the path where the two overlapping strips differ least
const cost = [];
const from = [];
for (let y = 0; y < H; y++) {
  cost.push([]);
  from.push([]);
  for (let x = 0; x < OVERLAP; x++) {
    let e = 0;
    for (let c = 0; c < 3; c++) e += (data[at(x, y) + c] - data[at(W - OVERLAP + x, y) + c]) ** 2;
    let best = x;
    if (y) for (const p of [x - 1, x + 1]) if (p >= 0 && p < OVERLAP && cost[y - 1][p] < cost[y - 1][best]) best = p;
    cost[y][x] = e + (y ? cost[y - 1][best] : 0);
    from[y][x] = best;
  }
}
const cut = new Array(H);
cut[H - 1] = cost[H - 1].indexOf(Math.min(...cost[H - 1]));
for (let y = H - 1; y > 0; y--) cut[y - 1] = from[y][cut[y]];

const TW = W - OVERLAP;
const tile = Buffer.alloc(TW * H * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < TW; x++) {
    // left of the cut continues the end of the image, right of it is the start
    const head = x < OVERLAP ? Math.max(0, Math.min(1, (x - cut[y]) / FEATHER + 0.5)) : 1;
    for (let c = 0; c < 4; c++) {
      const tail = head < 1 ? data[at(TW + x, y) + c] : 0;
      tile[(y * TW + x) * 4 + c] = Math.round(data[at(x, y) + c] * head + tail * (1 - head));
    }
  }

// clear the backdrop from the top down, then soften the grass edge that was blended with white
const clear = new Uint8Array(TW * H);
const stack = [];
for (let x = 0; x < TW; x++) stack.push(x);
const darkest = (p) => Math.min(tile[p * 4], tile[p * 4 + 1], tile[p * 4 + 2]);
while (stack.length) {
  const p = stack.pop();
  if (clear[p] || darkest(p) < WHITE) continue;
  clear[p] = 1;
  const x = p % TW;
  stack.push((p - x) + ((x + 1) % TW), (p - x) + ((x + TW - 1) % TW));
  if (p >= TW) stack.push(p - TW);
  if (p + TW < TW * H) stack.push(p + TW);
}
let edge = clear;
for (let pass = 0; pass < 2; pass++) {
  const next = Uint8Array.from(edge);
  for (let p = TW; p < TW * (H - 1); p++) {
    if (edge[p] || !(edge[p - 1] || edge[p + 1] || edge[p - TW] || edge[p + TW])) continue;
    next[p] = 1;
    const a = Math.min(1, (255 - darkest(p)) / 200);
    if (a >= 1) continue;
    for (let c = 0; c < 3; c++) tile[p * 4 + c] = Math.max(0, Math.round((tile[p * 4 + c] - 255 * (1 - a)) / Math.max(a, 0.05)));
    tile[p * 4 + 3] = Math.round(a * 255);
  }
  edge = next;
}
let top = H;
for (let p = 0; p < TW * H; p++) {
  if (clear[p]) tile[p * 4 + 3] = 0;
  else top = Math.min(top, (p / TW) | 0);
}
const result = await sharp(tile, { raw: { width: TW, height: H, channels: 4 } })
  .extract({ left: 0, top, width: TW, height: H - top })
  .webp({ quality: 90, alphaQuality: 100 })
  .toFile(out);
const last = (TW * (H - 1) + (TW >> 1)) * 4;
console.log({ width: result.width, height: result.height, bottomColor: "#" + [0, 1, 2].map((c) => tile[last + c].toString(16).padStart(2, "0")).join("") });
