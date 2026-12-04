// Cuts the mine art out of the 1536×1024 asset sheet (the labelled one with tiles, carts,
// ores and lamps) into assets/defense/mine. Objects sit on a painted gradient, so they are
// matted with macOS's on-device subject lifting (tools/lift-foreground.swift, macOS 14+).
//   node tools/process-mine.mjs <sheet.png> <outDir>
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const [sheet, outDir] = process.argv.slice(2);
const tmp = mkdtempSync(path.join(os.tmpdir(), "mine-"));
const lift = path.join(tmp, "lift");
execFileSync("swiftc", ["-O", path.join(path.dirname(fileURLToPath(import.meta.url)), "lift-foreground.swift"), "-o", lift]);

// [left, top, right, bottom] on the sheet
const OBJECTS = {
  "cart-stone": [28, 732, 134, 832], "cart-gold": [142, 732, 248, 832], "cart-crystal": [256, 728, 362, 832],
  rail: [372, 758, 506, 828], barrier: [702, 738, 798, 830], rocks: [18, 882, 114, 956],
  "ore-gold": [114, 862, 201, 956], "ore-blue": [202, 864, 286, 956], "ore-purple": [286, 856, 372, 956],
  pickaxe: [380, 864, 470, 954], crate: [476, 884, 556, 956], chest: [560, 874, 634, 956],
  barrel: [638, 874, 708, 956], sack: [714, 878, 796, 954], "lamp-post": [854, 730, 946, 848],
  lanterns: [964, 732, 1142, 838], stalagmites: [840, 872, 1016, 986], banner: [1282, 866, 1378, 996],
  crystals: [1376, 890, 1530, 992],
};
const webp = (img, name) => img.webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(outDir, `${name}.webp`));
const box = ([x0, y0, x1, y1]) => ({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 });

for (const [name, b] of Object.entries(OBJECTS)) {
  const big = path.join(tmp, `${name}.png`);
  const cut = path.join(tmp, `${name}-cut.png`);
  await sharp(sheet).extract(box(b)).resize({ width: (b[2] - b[0]) * 4 }).png().toFile(big); // cleaner mask when enlarged
  execFileSync(lift, [big, cut]);
  const small = await sharp(cut).resize({ width: (b[2] - b[0]) * 2 }).png().toBuffer();
  await webp(sharp(small).trim(), name);
}

const rounded = async (buffer, w, h, r) =>
  sharp(buffer).ensureAlpha().composite([{ input: Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}"/></svg>`), blend: "dest-in" }]).png().toBuffer();
const piece = (b, mirror = false) => sharp(sheet).extract(box(b)).flop(mirror).png().toBuffer();
const canvas = (width, height, layers) => sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers).png().toBuffer();

// an opened floor: the room set's corners with its middle column repeated between them
const MIDDLES = 9;
const rows = [[72, 178], [295, 400]];
const layers = [];
let y = 0;
for (const [y0, y1] of rows) {
  let x = 0;
  const cols = [[1200, 1299], ...Array(MIDDLES).fill([1308, 1404]), [1413, 1512]];
  for (const [i, [x0, x1]] of cols.entries()) {
    layers.push({ input: await piece([x0, y0, x1, y1], i % 2 === 0 && i > 0 && i <= MIDDLES), left: x, top: y });
    x += x1 - x0;
  }
  y += y1 - y0;
}
const roomW = 99 * 2 + 96 * MIDDLES;
await webp(sharp(await rounded(await canvas(roomW, y, layers), roomW, y, 28)), "room");

// solid ground still to be dug: two rows of the plain tiles
const TILES = [[20, 71, 141, 201], [154, 71, 275, 201], [289, 71, 410, 201]];
const COLS = 11;
const ORDER = [0, 1, 0, 1, 2, 0, 1, 1, 0, 2, 1, 1, 2, 0, 1, 0, 0, 1, 2, 0, 1, 0];
const blocks = [];
for (let i = 0; i < COLS * 2; i++) {
  const t = await piece(TILES[ORDER[i]], i % 3 === 1);
  blocks.push({ input: await rounded(t, 121, 130, 12), left: (i % COLS) * 121, top: Math.floor(i / COLS) * 130 });
}
await webp(sharp(await canvas(121 * COLS, 260, blocks)), "rock");

await webp(sharp(await rounded(await piece([22, 509, 176, 646]), 154, 137, 12)), "entrance");
console.log("done", outDir);
