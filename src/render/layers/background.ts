// Side-view parallax backdrop: sky → far mountains → clouds → mid hills/village → ground.
// Each layer draws its generated image when present in the manifest, otherwise a
// procedural stand-in in the same palette as the reference art.
import { Skia, TileMode, vec } from "@shopify/react-native-skia";
import { backgroundLayers, type BgLayer } from "../../assets/manifest";
import { color, fill, stroke, type RenderCtx } from "../context";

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
    ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, top, w + 1, h), fill);
  }
  return true;
}

const MEADOW_LINE = 0.853; // where the panorama art meets its meadow

/** Panorama: scaled so its meadow line sits just above the ground; zooming out reveals more sky. */
function drawPanorama(ctx: RenderCtx): boolean {
  const src = backgroundLayers.panorama;
  const sheet = src ? ctx.bank.get(src) : undefined;
  if (!sheet) return false;
  const img = sheet.image;
  const g = ctx.cam.groundY;
  // Height grows gently with zoom (parallax 0.3) but always fills down from the top edge.
  const h = Math.max((g + 8) / MEADOW_LINE, (g / MEADOW_LINE) * (0.7 + 0.3 * ctx.cam.zoom));
  const top = g + 8 - h * MEADOW_LINE - 12 * ctx.cam.zoom;
  const w = (img.width() / img.height()) * h;
  const x0 = (ctx.vp.width - w) / 2 > 0 ? 0 : -(w - ctx.vp.width) * 0.15;
  ctx.canvas.drawRect(Skia.XYWHRect(0, 0, ctx.vp.width, Math.max(0, top + 2)), color(fill, "#2fa3f7"));
  for (let x = x0; x < ctx.vp.width; x += w) {
    ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, top, w + 1, h), fill);
  }
  return true;
}

/** Tileable grass+soil strip; the grass edge sits on the ground line. */
function drawGroundStrip(ctx: RenderCtx): boolean {
  const src = backgroundLayers.ground;
  const sheet = src ? ctx.bank.get(src) : undefined;
  if (!sheet) return false;
  const img = sheet.image;
  const g = ctx.cam.groundY;
  const h = Math.max(90, (ctx.vp.height - g) * 1.2, 150 * ctx.cam.zoom);
  const top = g - h * 0.1;
  const w = (img.width() / img.height()) * h;
  for (let x = 0; x < ctx.vp.width; x += w - 1) {
    ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, top, w, h), fill);
  }
  return true;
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

function cloud(ctx: RenderCtx, x: number, y: number, s: number) {
  color(fill, "#ffffff", 0.95);
  const c = ctx.canvas;
  c.drawCircle(x, y, 22 * s, fill);
  c.drawCircle(x + 26 * s, y - 10 * s, 28 * s, fill);
  c.drawCircle(x + 56 * s, y, 22 * s, fill);
  c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - 20 * s, y - 4 * s, 98 * s, 26 * s), 13 * s, 13 * s), fill);
  color(fill, "#cfe3f5", 0.9);
  c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - 16 * s, y + 14 * s, 90 * s, 8 * s), 4 * s, 4 * s), fill);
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

  // Clouds drift slowly regardless of camera.
  if (!drawImageLayer(ctx, "cloud", 20, 120, 0.05, ctx.t * 10)) {
    const span = width + 260;
    const clouds = [
      [0.1, 0.12, 1.1],
      [0.42, 0.06, 0.8],
      [0.7, 0.16, 1.3],
      [0.92, 0.08, 0.9],
    ] as const;
    for (const [fx, fy, s] of clouds) {
      const x = ((fx * span + ctx.t * 9 * s) % span) - 130;
      cloud(ctx, x, ctx.vp.height * fy + 24, s * Math.max(0.7, z));
    }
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

  // Ground: grass lip + dirt band down to the screen bottom.
  if (!drawGroundStrip(ctx)) {
    ctx.canvas.drawRect(Skia.XYWHRect(0, g, width, ctx.vp.height - g), color(fill, "#c98a4b"));
    ctx.canvas.drawRect(Skia.XYWHRect(0, g + (ctx.vp.height - g) * 0.45, width, ctx.vp.height), color(fill, "#b3753c"));
    ctx.canvas.drawRect(Skia.XYWHRect(0, g - 6 * z, width, 12 * z), color(fill, "#9ccc4a"));
    ctx.canvas.drawRect(Skia.XYWHRect(0, g + 5 * z, width, 4 * z), color(fill, "#6f9d2f"));
    for (let i = 0; i < 14; i++) {
      const x = ((i * 137.5) % width) + 10;
      const y = g + 18 * z + ((i * 53) % Math.max(1, ctx.vp.height - g - 20));
      ctx.canvas.drawOval(Skia.XYWHRect(x, y, 12 * z, 6 * z), color(fill, "#a0683a"));
    }
  }
}
