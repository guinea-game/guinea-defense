// Turns a generated grid sheet (flat #00FF00 background) into per-row sprite strips.
//   node tools/process-sheet.mjs <sheet.png> <cols> <rows> <outDir> <name> <row1,row2,...> [frame=160]
// Chroma key is the strict threshold only (G>150, R<120, B<120) so dark outlines that
// anti-alias against the green are never eaten.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [src, colsArg, rowsArg, outDir, name, rowNames, frameArg] = process.argv.slice(2);
const cols = Number(colsArg);
const rows = Number(rowsArg);
const FRAME = Number(frameArg ?? 160);
const labels = rowNames.split(",");

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  if (data[i + 1] > 150 && data[i] < 120 && data[i + 2] < 120) data[i + 3] = 0;
}
const keyed = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
const keyedBuf = await keyed.png().toBuffer();
const cw = Math.floor(info.width / cols);
const ch = Math.floor(info.height / rows);
const side = Math.min(cw, ch);
fs.mkdirSync(outDir, { recursive: true });

for (let r = 0; r < rows; r++) {
  if (!labels[r] || labels[r] === "-") continue;
  const frames = [];
  for (let c = 0; c < cols; c++) {
    const left = c * cw + Math.floor((cw - side) / 2);
    const top = r * ch + Math.floor((ch - side) / 2);
    frames.push(
      await sharp(keyedBuf).extract({ left, top, width: side, height: side }).resize(FRAME, FRAME, { kernel: "lanczos3" }).png().toBuffer(),
    );
  }
  const out = path.join(outDir, `${name}-${labels[r]}-strip.webp`);
  await sharp({ create: { width: FRAME * cols, height: FRAME, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(frames.map((input, i) => ({ input, left: i * FRAME, top: 0 })))
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(out);
  console.log("wrote", out);
}
