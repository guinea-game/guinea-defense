// Side-view parallax backdrop: sky → far mountains → mid hills/village → ground.
// Each layer draws its generated image when present in the manifest, otherwise a
// procedural stand-in in the same palette as the reference art.
import { Skia, TileMode, vec } from "@shopify/react-native-skia";
import { backgroundLayers, cloudSprites, type BgLayer } from "../../assets/manifest";
import { color, fill, imagePaint, stroke, type RenderCtx } from "../context";

const skyPaint = Skia.Paint();
let skyKey = "";

function drawImageLayer(ctx: RenderCtx, layer: BgLayer, top: number, height: number, parallax: number, drift = 0): boolean {
  const src = backgroundLayers[layer];
  const sheet = src ? ctx.bank.get(src) : undefined;
  if (!sheet) return false;
  const img = sheet.image;
  const h = height;
  const w = (img.width() / img.height()) * h;
  const offset = ((ctx.cam.x * ctx.cam.zoom * parallax + drift) % w + w) % w;
  for (let x = -offset; x < ctx.vp.width; x += w) {
    ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, top, w + 1, h), imagePaint);
  }
  return true;
}

const PATH_CENTER = 0.79; // middle of the dirt path, as a fraction of the panorama's height

/**
 * Panorama: positioned so the middle of its dirt path lies on the ground line (the wall's
 * base); whatever hangs below is hidden by the ground strip (drawGround). It always covers
 * the screen, and grows and shrinks with the camera zoom (around that line).
 */
function drawPanorama(ctx: RenderCtx): boolean {
  const src = backgroundLayers.panorama;
  const sheet = src ? ctx.bank.get(src) : undefined;
  if (!sheet) return false;
  const img = sheet.image;
  const aspect = img.width() / img.height();
  const g = ctx.cam.groundY;
  const cover = Math.max(ctx.vp.height, ctx.vp.width / aspect);
  const zoomed = Math.max(1, 0.8 + 0.95 * ctx.cam.zoom);
  // The underground view pulls the backdrop out as far as it can still cover the screen.
  const h = Math.max(g / PATH_CENTER, cover * (zoomed + (1 - zoomed) * ctx.cam.depth));
  const w = h * aspect;
  // crop mostly from the right, keeping the village in view; drifts a little as the real-size mine scrolls
  const scrolled = ctx.cam.x * ctx.cam.zoom + 16 * ctx.cam.zoom + (ctx.vp.leftInset ?? 0);
  const x = Math.max(ctx.vp.width - w, Math.min(0, (ctx.vp.width - w) * 0.15 - scrolled * 0.12));
  ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, g - h * PATH_CENTER, w, h), imagePaint);
  return true;
}

/**
 * One band of clouds on an endless loop: they enter from the right, cross the sky and come
 * round again. size = screen widths per source pixel, span = loop length in screen widths,
 * speed in points per second, low/high = where their undersides sit (fraction of the ground line).
 */
type CloudBand = { list: number[]; size: number; span: number; speed: number; parallax: number; low: number; high: number; alpha: number };
const CLOUD_BANDS: CloudBand[] = [
  { list: cloudSprites.far, size: 0.0006, span: 2.2, speed: 5, parallax: 0.04, low: 0.42, high: 0.2, alpha: 0.85 },
  { list: cloudSprites.near, size: 0.00026, span: 3.6, speed: 11, parallax: 0.09, low: 0.34, high: 0.17, alpha: 1 },
];
const CLOUD_HEIGHTS = [0.55, 0.1, 0.9, 0.35, 0.75, 0, 1]; // between high (0) and low (1), uneven on purpose

function drawClouds(ctx: RenderCtx) {
  const { width } = ctx.vp;
  const zoomed = 0.7 + 0.5 * ctx.cam.zoom;
  for (const band of CLOUD_BANDS) {
    const span = width * band.span;
    band.list.forEach((src, i) => {
      const img = ctx.bank.get(src)?.image;
      if (!img) return;
      const w = img.width() * band.size * width * zoomed;
      const h = (img.height() / img.width()) * w;
      const travelled = ctx.t * band.speed + ctx.cam.x * ctx.cam.zoom * band.parallax;
      // The first cloud of each band starts on screen; the rest queue up behind it.
      const at = (((i + 0.3) / band.list.length) * span - travelled) % span;
      const x = (at < 0 ? at + span : at) - w;
      if (x > width) return;
      const level = band.high + (band.low - band.high) * CLOUD_HEIGHTS[i % CLOUD_HEIGHTS.length];
      imagePaint.setAlphaf(band.alpha);
      ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, ctx.cam.groundY * level - h, w, h), imagePaint);
    });
  }
  imagePaint.setAlphaf(1);
}

const GROUND_TILE_W = 550; // world units covered by one tile
const GROUND_DEEPEST = "#522928"; // bottom row of the art (printed by tools/process-ground.mjs)

/** Grass and the dirt under it (top at cam.floorY), repeated sideways with the camera. */
function drawGround(ctx: RenderCtx) {
  const src = backgroundLayers.ground;
  const img = src ? ctx.bank.get(src)?.image : undefined;
  if (!img) return;
  const w = GROUND_TILE_W * ctx.cam.zoom;
  const h = (img.height() / img.width()) * w;
  const top = ctx.cam.floorY;
  const bottom = ctx.vp.height + (ctx.vp.floorDepth ?? 0);
  const offset = ((ctx.cam.x * ctx.cam.zoom) % w + w) % w;
  if (top + h < bottom) ctx.canvas.drawRect(Skia.XYWHRect(0, top + h - 1, ctx.vp.width, bottom - top - h + 1), color(fill, GROUND_DEEPEST));
  for (let x = -offset; x < ctx.vp.width; x += w) {
    ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, top, w + 1, h), imagePaint);
  }
}

const vignettePaint = Skia.Paint();
let vignetteKey = "";

/** Soft radial darkening at the screen edges — cheap depth cue, screen-space (ignores camera/shake). */
export function drawVignette(ctx: RenderCtx) {
  const { width } = ctx.vp;
  const height = ctx.vp.height + (ctx.vp.floorDepth ?? 0);
  const key = `${width}x${height}`;
  if (key !== vignetteKey) {
    vignetteKey = key;
    const r = Math.hypot(width, height) * 0.62;
    vignettePaint.setShader(
      Skia.Shader.MakeRadialGradient(vec(width / 2, height * 0.42), r, [Skia.Color("rgba(10,10,5,0)"), Skia.Color("rgba(10,10,5,0)"), Skia.Color("rgba(8,8,4,0.32)")], [0, 0.72, 1], TileMode.Clamp),
    );
  }
  ctx.canvas.drawRect(Skia.XYWHRect(0, 0, width, height), vignettePaint);
}

function sky(ctx: RenderCtx) {
  const { width, height } = ctx.vp;
  const key = `${width}x${height}`;
  if (key !== skyKey) {
    skyKey = key;
    skyPaint.setShader(
      Skia.Shader.MakeLinearGradient(vec(0, 0), vec(0, height), [Skia.Color("#3f8fe8"), Skia.Color("#8cc8f7"), Skia.Color("#d7efff")], [0, 0.6, 1], TileMode.Clamp),
    );
  }
  ctx.canvas.drawRect(Skia.XYWHRect(0, 0, width, height), skyPaint);
}

function hillPath(ctx: RenderCtx, baseY: number, amp: number, wavelength: number, phase: number) {
  const p = Skia.PathBuilder.Make();
  const { width, height } = ctx.vp;
  p.moveTo(0, height);
  for (let x = 0; x <= width + 20; x += 20) {
    const y = baseY - amp * (0.6 + 0.4 * Math.sin((x + phase) / wavelength) * Math.cos((x + phase) / (wavelength * 2.3)));
    p.lineTo(x, y);
  }
  p.lineTo(width, height);
  p.close();
  return p.build();
}

function windmill(ctx: RenderCtx, x: number, groundY: number, s: number) {
  const c = ctx.canvas;
  const body = Skia.PathBuilder.Make();
  body.moveTo(x - 12 * s, groundY);
  body.lineTo(x - 7 * s, groundY - 46 * s);
  body.lineTo(x + 7 * s, groundY - 46 * s);
  body.lineTo(x + 12 * s, groundY);
  body.close();
  c.drawPath(body.build(), color(fill, "#f3e6cf"));
  c.drawPath(body.build(), color(stroke, "#8a6a4a"));
  const hub = { x, y: groundY - 44 * s };
  const a = ctx.t * 0.8;
  for (let i = 0; i < 4; i++) {
    const ang = a + (i * Math.PI) / 2;
    const ex = hub.x + Math.cos(ang) * 30 * s;
    const ey = hub.y + Math.sin(ang) * 30 * s;
    stroke.setStrokeWidth(5 * s);
    c.drawLine(hub.x, hub.y, ex, ey, color(stroke, "#e9d7b8"));
  }
  stroke.setStrokeWidth(1.5);
  c.drawCircle(hub.x, hub.y, 3 * s, color(fill, "#8a6a4a"));
}

function house(ctx: RenderCtx, x: number, groundY: number, s: number) {
  const c = ctx.canvas;
  c.drawRect(Skia.XYWHRect(x, groundY - 18 * s, 30 * s, 18 * s), color(fill, "#f6ecd8"));
  const roof = Skia.PathBuilder.Make();
  roof.moveTo(x - 4 * s, groundY - 18 * s);
  roof.lineTo(x + 15 * s, groundY - 32 * s);
  roof.lineTo(x + 34 * s, groundY - 18 * s);
  roof.close();
  c.drawPath(roof.build(), color(fill, "#e0894a"));
  c.drawRect(Skia.XYWHRect(x + 12 * s, groundY - 10 * s, 6 * s, 10 * s), color(fill, "#9a6a40"));
}

function tree(ctx: RenderCtx, x: number, groundY: number, s: number, tint: string) {
  const c = ctx.canvas;
  c.drawRect(Skia.XYWHRect(x - 2 * s, groundY - 10 * s, 4 * s, 10 * s), color(fill, "#7a5232"));
  c.drawCircle(x, groundY - 18 * s, 11 * s, color(fill, tint));
  c.drawCircle(x - 7 * s, groundY - 12 * s, 8 * s, color(fill, tint));
  c.drawCircle(x + 7 * s, groundY - 12 * s, 8 * s, color(fill, tint));
}

export function drawBackground(ctx: RenderCtx) {
  const { width } = ctx.vp;
  const g = ctx.cam.groundY;
  const z = ctx.cam.zoom;
  const horizon = g - 70 * z;

  // Generated panorama covers sky + far + mid in one image; procedural layers are the fallback.
  const panorama = drawPanorama(ctx);
  if (!panorama && !drawImageLayer(ctx, "sky", 0, g, 0)) sky(ctx);

  // Far mountains — barely move with the camera.
  if (!panorama && !drawImageLayer(ctx, "far", horizon - 200 * Math.max(0.7, z), 200 * Math.max(0.7, z), 0.1)) {
    const mountain = Skia.PathBuilder.Make();
    const peakY = horizon - 150 * Math.max(0.6, z * 0.9);
    mountain.moveTo(width * 0.45, horizon + 10);
    mountain.lineTo(width * 0.68, peakY);
    mountain.lineTo(width * 0.76, peakY + 18);
    mountain.lineTo(width * 0.98, horizon + 10);
    mountain.close();
    ctx.canvas.drawPath(mountain.build(), color(fill, "#6f8fc7"));
    const snow = Skia.PathBuilder.Make();
    snow.moveTo(width * 0.64, peakY + 26);
    snow.lineTo(width * 0.68, peakY);
    snow.lineTo(width * 0.72, peakY + 14);
    snow.close();
    ctx.canvas.drawPath(snow.build(), color(fill, "#dbe7fb"));
    ctx.canvas.drawPath(hillPath(ctx, horizon + 6, 40, 140, 0), color(fill, "#8fb07a"));
  }

  // Mid layer: rolling hills with a little village and windmill.
  if (!panorama && !drawImageLayer(ctx, "mid", horizon - 60 * z, g - horizon + 60 * z, 0.4)) {
    ctx.canvas.drawPath(hillPath(ctx, horizon + 30 * z, 26 * z, 90, 400), color(fill, "#76a85a"));
    const s = Math.max(0.6, z);
    windmill(ctx, width * 0.58, horizon + 20 * z, s);
    house(ctx, width * 0.62, horizon + 26 * z, s);
    house(ctx, width * 0.5, horizon + 30 * z, s * 0.9);
    tree(ctx, width * 0.45, horizon + 32 * z, s, "#4f8a3c");
    tree(ctx, width * 0.72, horizon + 28 * z, s * 1.2, "#5c9a45");
    tree(ctx, width * 0.86, horizon + 30 * z, s, "#4f8a3c");
    ctx.canvas.drawPath(hillPath(ctx, g - 8 * z, 16 * z, 70, 90), color(fill, "#8cc063"));
  }

  drawClouds(ctx);
  drawGround(ctx);
}
