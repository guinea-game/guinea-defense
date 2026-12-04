// Re-cuts monster strips for the side view: every frame is moved so the lowest solid pixel
// (the feet) sits on the row the battle renderer treats as the ground. The 기니 키우기
// originals have uneven empty space underneath, which reads as floating here.
//   node tools/ground-mob.mjs <outDir> <strip.webp>...
import path from "node:path";
import sharp from "sharp";

const FRAME = 160;
const BOX_SCALE_DROP = 0.05; // drawMonster puts the frame's bottom edge this far below the ground
const FEET = Math.round(FRAME * (1 - BOX_SCALE_DROP)); // first row under the feet

const [outDir, ...files] = process.argv.slice(2);
for (const file of files) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(data.length);
  const moved = [];
  for (let left = 0; left < info.width; left += FRAME) {
    let bottom = 0;
    for (let y = 0; y < info.height; y++)
      for (let x = left; x < left + FRAME; x++) if (data[(y * info.width + x) * 4 + 3] > 128) bottom = y + 1;
    const dy = FEET - bottom;
    moved.push(dy);
    for (let y = Math.max(0, -dy); y < Math.min(info.height, info.height - dy); y++) {
      const from = (y * info.width + left) * 4;
      data.copy(out, ((y + dy) * info.width + left) * 4, from, from + FRAME * 4);
    }
  }
  const target = path.join(outDir, path.basename(file));
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(target);
  console.log(target, "moved down", moved.join(" "));
}
