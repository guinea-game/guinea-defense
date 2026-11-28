// Side-view parallax backdrop: sky → far mountains → mid hills/village → ground.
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

const MEADOW_LINE = 0.853; // where the panorama art meets its own foreground meadow/path

/**
 * Panorama: scaled so its meadow line sits just above the ground. The art's own foreground
 * band (below the meadow line) now carries the floor all the way to the bottom of the
 * screen — there's no separate tileable ground strip layered on top of it any more, since
 * that always came from a different-looking asset and clashed with the panorama's art.
 */
function drawPanorama(ctx: RenderCtx): boolean {
  const src = backgroundLayers.panorama;
  const sheet = src ? ctx.bank.get(src) : undefined;
  if (!sheet) return false;
  const img = sheet.image;
  const g = ctx.cam.groundY;
  // The meadow line's absolute Y position only depends on `g`/zoom (the `h * MEADOW_LINE`
  // term cancels out of `top + h * MEADOW_LINE`), so `h` can grow freely to reach the
  // bottom of the viewport without ever moving the meadow line away from the ground.
  const h = Math.max(
    (g + 8) / MEADOW_LINE,
    (g / MEADOW_LINE) * (0.7 + 0.3 * ctx.cam.zoom),
    // +40 margin so no sliver of the groundBand strip is ever left uncovered.
    (ctx.vp.height - g + 40 + 12 * ctx.cam.zoom) / (1 - MEADOW_LINE),
  );
  const top = g + 8 - h * MEADOW_LINE - 12 * ctx.cam.zoom;
  const w = (img.width() / img.height()) * h;
  const x0 = (ctx.vp.width - w) / 2 > 0 ? 0 : -(w - ctx.vp.width) * 0.15;
  ctx.canvas.drawRect(Skia.XYWHRect(0, 0, ctx.vp.width, Math.max(0, top + 2)), color(fill, "#2fa3f7"));
  // Backstop in the art's own foreground green, in case rounding ever leaves a sliver
  // below the image short of the viewport's bottom edge.
  ctx.canvas.drawRect(Skia.XYWHRect(0, top + h - 4, ctx.vp.width, ctx.vp.height - (top + h) + 8), color(fill, "#7a8734"));
  for (let x = x0; x < ctx.vp.width; x += w) {
    ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(x, top, w + 1, h), fill);
  }
  return true;
}

const vignettePaint = Skia.Paint();
let vignetteKey = "";

/** Soft radial darkening at the screen edges — cheap depth cue, screen-space (ignores camera/shake). */
export function drawVignette(ctx: RenderCtx) {
  const { width, height } = ctx.vp;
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
}
