// Brings monsters over from 기니 키우기: every strip is scaled to 160px frames and each frame
// is moved so the lowest solid pixel (the feet) sits on the battle renderer's ground row.
//   node tools/import-mob.mjs <spriteDir> <outDir> <name>...
import path from "node:path";
import sharp from "sharp";

const FRAME = 160;
const FEET = Math.round(FRAME * 0.95); // matches tools/ground-mob.mjs

const [srcDir, outDir, ...names] = process.argv.slice(2);
for (const name of names) {
  for (const pose of ["idle", "hit", "die"]) {
    const file = `${name}-${pose}-strip.webp`;
    const src = sharp(path.join(srcDir, file));
    const meta = await src.metadata();
    const frames = Math.round(meta.width / meta.height);
    const width = frames * FRAME;
    const data = await src.resize(width, FRAME).ensureAlpha().raw().toBuffer();
    const out = Buffer.alloc(data.length);
    for (let left = 0; left < width; left += FRAME) {
      let bottom = 0;
      for (let y = 0; y < FRAME; y++)
        for (let x = left; x < left + FRAME; x++) if (data[(y * width + x) * 4 + 3] > 128) bottom = y + 1;
      const dy = bottom ? FEET - bottom : 0;
      for (let y = Math.max(0, -dy); y < Math.min(FRAME, FRAME - dy); y++) {
        const from = (y * width + left) * 4;
        data.copy(out, ((y + dy) * width + left) * 4, from, from + FRAME * 4);
      }
    }
    await sharp(out, { raw: { width, height: FRAME, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(outDir, file));
    console.log(file, frames);
  }
}
