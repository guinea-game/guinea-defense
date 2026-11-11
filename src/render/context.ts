import { BlendMode, PaintStyle, Skia, type SkCanvas, type SkFont, type SkPaint } from "@shopify/react-native-skia";
import type { Strip } from "../assets/manifest";
import type { Camera, Viewport } from "../game/camera";
import type { ImageBank } from "./images";

export type RenderCtx = {
  canvas: SkCanvas;
  cam: Camera;
  vp: Viewport;
  bank: ImageBank;
  font: SkFont;
  fontBig: SkFont;
  /** Wall-clock seconds (for ambient motion like clouds and flags). */
  t: number;
};

// ── shared paints (created once, mutated per draw) ───────────────────────────
export const fill = Skia.Paint();
fill.setAntiAlias(true);
export const stroke = Skia.Paint();
stroke.setAntiAlias(true);
stroke.setStyle(PaintStyle.Stroke);
export const imagePaint = Skia.Paint();
imagePaint.setAntiAlias(true);
export const flashPaint = Skia.Paint();
flashPaint.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color("rgba(255,255,255,0.85)"), BlendMode.SrcATop));
export const hurtPaint = Skia.Paint();
hurtPaint.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color("rgba(255,70,50,0.55)"), BlendMode.SrcATop));
export const slowPaint = Skia.Paint();
slowPaint.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color("rgba(120,170,255,0.35)"), BlendMode.SrcATop));

export function color(paint: SkPaint, c: string, alpha = 1) {
  paint.setColor(Skia.Color(c));
  paint.setAlphaf(alpha);
  return paint;
}

export function sx(ctx: RenderCtx, x: number) {
  return (x - ctx.cam.x) * ctx.cam.zoom;
}
export function sy(ctx: RenderCtx, y: number) {
  return ctx.cam.groundY - y * ctx.cam.zoom;
}
export function sz(ctx: RenderCtx, v: number) {
  return v * ctx.cam.zoom;
}

/** World-space rect (y = bottom edge) → Skia rect. */
export function wrect(ctx: RenderCtx, x: number, y: number, w: number, h: number) {
  return Skia.XYWHRect(sx(ctx, x), sy(ctx, y + h), sz(ctx, w), sz(ctx, h));
}

export function fillRect(ctx: RenderCtx, x: number, y: number, w: number, h: number, c: string, alpha = 1) {
  ctx.canvas.drawRect(wrect(ctx, x, y, w, h), color(fill, c, alpha));
}

export function strokeRect(ctx: RenderCtx, x: number, y: number, w: number, h: number, c: string, width = 2) {
  stroke.setStrokeWidth(Math.max(1, width * ctx.cam.zoom));
  ctx.canvas.drawRect(wrect(ctx, x, y, w, h), color(stroke, c));
}

/**
 * Draws one frame of a strip. `box` is the world-size of the square frame box, anchored
 * at its bottom-centre (feet) on (x, y). Returns false when the sheet isn't loaded.
 */
export function drawFrame(
  ctx: RenderCtx,
  strip: Strip,
  frame: number,
  x: number,
  y: number,
  box: number,
  opts: { flip?: boolean; paint?: SkPaint; alpha?: number; squashY?: number; rotate?: number } = {},
): boolean {
  const sheet = ctx.bank.get(strip.src);
  if (!sheet) return false;
  const f = Math.max(0, Math.min(strip.frames - 1, Math.floor(frame)));
  const col = f % sheet.cols;
  const row = Math.floor(f / sheet.cols);
  const src = Skia.XYWHRect(col * strip.frameW, row * strip.frameH, strip.frameW, strip.frameH);
  const w = sz(ctx, box);
  const h = (w * strip.frameH) / strip.frameW * (opts.squashY ?? 1);
  const cx = sx(ctx, x);
  const fy = sy(ctx, y);
  const dst = Skia.XYWHRect(cx - w / 2, fy - h, w, h);
  const paint = opts.paint ?? imagePaint;
  const prevAlpha = paint.getAlphaf();
  if (opts.alpha !== undefined) paint.setAlphaf(opts.alpha);
  const { canvas } = ctx;
  const transformed = opts.flip || opts.rotate;
  if (transformed) {
    canvas.save();
    canvas.translate(cx, fy - h / 2);
    if (opts.rotate) canvas.rotate(opts.rotate, 0, 0);
    if (opts.flip) canvas.scale(-1, 1);
    canvas.translate(-cx, -(fy - h / 2));
  }
  canvas.drawImageRect(sheet.image, src, dst, paint);
  if (transformed) canvas.restore();
  if (opts.alpha !== undefined) paint.setAlphaf(prevAlpha);
  return true;
}

/** Frame index for a looping strip at time t. */
export function loopFrame(strip: Strip, t: number) {
  return Math.floor((t / strip.duration) * strip.frames) % strip.frames;
}

/** Frame index for a one-shot strip, clamped to the last frame. */
export function onceFrame(strip: Strip, t: number) {
  return Math.min(strip.frames - 1, Math.floor((t / strip.duration) * strip.frames));
}
