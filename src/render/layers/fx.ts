import { PaintStyle, Skia, StrokeJoin } from "@shopify/react-native-skia";
import { effectSprites } from "../../assets/manifest";
import type { Effect, World } from "../../game/types";
import { color, drawFrame, fill, onceFrame, stroke, sx, sy, sz, type RenderCtx } from "../context";

const EFFECT_BOX: Record<Effect["kind"], number> = {
  hit: 70,
  magicHit: 70,
  coin: 26,
  bossBurst: 200,
  explosion: 150,
  dust: 40,
  evolve: 100,
  muzzle: 30,
};

function proceduralEffect(ctx: RenderCtx, e: Effect) {
  const k = e.t / e.duration;
  const x = sx(ctx, e.x);
  const y = sy(ctx, e.y);
  const c = ctx.canvas;
  switch (e.kind) {
    case "muzzle": {
      const r = sz(ctx, 14 * e.scale) * (1 - k * 0.5);
      c.drawCircle(x, y, r, color(fill, "#fff3a0", 1 - k));
      c.drawCircle(x, y, r * 0.55, color(fill, "#ffffff", 1 - k));
      break;
    }
    case "dust": {
      for (let i = 0; i < 4; i++) {
        const dx = (i - 1.5) * sz(ctx, 9 * e.scale) * (1 + k);
        c.drawCircle(x + dx, y - sz(ctx, 6) * k * (i % 2 + 1), sz(ctx, 7 * e.scale) * (1 - k * 0.4), color(fill, "#d9c3a0", 0.7 * (1 - k)));
      }
      break;
    }
    case "evolve": {
      const r = sz(ctx, 50 * e.scale) * (0.4 + k);
      stroke.setStrokeWidth(sz(ctx, 5) * (1 - k) + 1);
      c.drawCircle(x, y, r, color(stroke, "#ffe27a", 1 - k));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + k * 2;
        const rr = r * (0.6 + 0.4 * ((i * 37) % 10) / 10);
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr - sz(ctx, 30) * k;
        const star = Skia.PathBuilder.Make();
        const s = sz(ctx, 5 * e.scale) * (1 - k);
        star.moveTo(px, py - s);
        star.lineTo(px + s * 0.3, py - s * 0.3);
        star.lineTo(px + s, py);
        star.lineTo(px + s * 0.3, py + s * 0.3);
        star.lineTo(px, py + s);
        star.lineTo(px - s * 0.3, py + s * 0.3);
        star.lineTo(px - s, py);
        star.lineTo(px - s * 0.3, py - s * 0.3);
        star.close();
        c.drawPath(star.build(), color(fill, i % 2 ? "#ffffff" : "#ffd34e", 1 - k));
      }
      break;
    }
    default: {
      const r = sz(ctx, 30 * e.scale) * (0.5 + k);
      c.drawCircle(x, y, r, color(fill, "#ffb347", 0.8 * (1 - k)));
    }
  }
}

export function drawEffects(ctx: RenderCtx, w: World) {
  for (const e of w.effects) {
    const strip = effectSprites[e.kind];
    if (strip) {
      const box = EFFECT_BOX[e.kind] * e.scale;
      const rise = e.kind === "coin" ? (e.t / e.duration) * 40 : 0;
      const alpha = e.kind === "coin" ? 1 - Math.max(0, e.t / e.duration - 0.6) / 0.4 : undefined;
      const footY = e.y - (box * strip.frameH) / strip.frameW / 2 + rise;
      if (drawFrame(ctx, strip, onceFrame(strip, (e.t / e.duration) * strip.duration), e.x, footY, box, { alpha })) continue;
    }
    proceduralEffect(ctx, e);
  }
}

const outline = Skia.Paint();
outline.setAntiAlias(true);
outline.setStyle(PaintStyle.Stroke);
outline.setStrokeJoin(StrokeJoin.Round);

export function drawTexts(ctx: RenderCtx, w: World) {
  for (const t of w.texts) {
    const font = t.big ? ctx.fontBig : ctx.font;
    const width = font.measureText(t.text).width;
    const alpha = t.t < 0.6 ? 1 : 1 - (t.t - 0.6) / 0.3;
    const pop = t.t < 0.1 ? 0.6 + t.t * 4 : 1;
    const x = sx(ctx, t.x) - (width * pop) / 2;
    const y = sy(ctx, t.y);
    ctx.canvas.save();
    ctx.canvas.translate(x, y);
    ctx.canvas.scale(pop, pop);
    outline.setStrokeWidth(t.big ? 5 : 4);
    outline.setColor(Skia.Color("#3a2414"));
    outline.setAlphaf(alpha);
    ctx.canvas.drawText(t.text, 0, 0, outline, font);
    ctx.canvas.drawText(t.text, 0, 0, color(fill, t.color, alpha), font);
    ctx.canvas.restore();
  }
}
