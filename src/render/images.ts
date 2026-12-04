import { Asset } from "expo-asset";
import { Skia, type SkImage, type SkTypeface } from "@shopify/react-native-skia";
import {
  allImageSources,
  effectSprites,
  minerSprite,
  monsterSprites,
  projectileSprites,
  unitSprites,
  type Strip,
} from "../assets/manifest";

/** A decoded sprite sheet. Long strips are re-packed into `cols` columns. */
export type Sheet = { image: SkImage; cols: number };
export type ImageBank = Map<number, Sheet>;

// Many mobile GPUs cap textures at 4096px; pixelfx strips run up to ~6000px wide.
const MAX_TEXTURE = 4096;

function stripsBySource(): Map<number, Strip> {
  const map = new Map<number, Strip>();
  const add = (s?: Strip) => s && map.set(s.src, s);
  Object.values(monsterSprites).forEach((m) => [m.idle, m.hit, m.die].forEach(add));
  Object.values(unitSprites).forEach((u) => [u.idle, u.attack, u.walk, u.cheer].forEach(add));
  Object.values(effectSprites).forEach(add);
  Object.values(projectileSprites).forEach(add);
  add(minerSprite);
  return map;
}

/** Resolves a require()d asset to a fetchable URI on both native and web. */
async function assetUri(src: number): Promise<string> {
  const asset = Asset.fromModule(src);
  if (!asset.localUri) await asset.downloadAsync();
  return asset.localUri ?? asset.uri;
}

async function decode(src: number): Promise<SkImage | null> {
  const uri = await assetUri(src);
  const data = await Skia.Data.fromURI(uri);
  return Skia.Image.MakeImageFromEncoded(data);
}

function repack(image: SkImage, strip: Strip): Sheet {
  if (image.width() <= MAX_TEXTURE) return { image, cols: strip.frames };
  const cols = Math.max(1, Math.floor(MAX_TEXTURE / strip.frameW));
  const rows = Math.ceil(strip.frames / cols);
  const surface = Skia.Surface.Make(cols * strip.frameW, rows * strip.frameH);
  if (!surface) return { image, cols: strip.frames };
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  for (let f = 0; f < strip.frames; f++) {
    const col = f % cols;
    const row = Math.floor(f / cols);
    canvas.drawImageRect(
      image,
      Skia.XYWHRect(f * strip.frameW, 0, strip.frameW, strip.frameH),
      Skia.XYWHRect(col * strip.frameW, row * strip.frameH, strip.frameW, strip.frameH),
      paint,
    );
  }
  surface.flush();
  return { image: surface.makeImageSnapshot(), cols };
}

export async function loadImageBank(onProgress?: (done: number, total: number) => void): Promise<ImageBank> {
  const sources = allImageSources();
  const strips = stripsBySource();
  const bank: ImageBank = new Map();
  let done = 0;
  await Promise.all(
    sources.map(async (src) => {
      try {
        const image = await decode(src);
        if (image) {
          const strip = strips.get(src);
          bank.set(src, strip ? repack(image, strip) : { image, cols: 1 });
        }
      } catch {
        // Missing art just falls back to procedural drawing.
      }
      onProgress?.(++done, sources.length);
    }),
  );
  return bank;
}

export async function loadTypeface(src: number): Promise<SkTypeface | null> {
  try {
    const uri = await assetUri(src);
    const data = await Skia.Data.fromURI(uri);
    return Skia.Typeface.MakeFreeTypeFaceFromData(data);
  } catch {
    return null;
  }
}
