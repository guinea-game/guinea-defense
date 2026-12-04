// Composes the wall from independent parts placed by wallModel. Every part checks the
// manifest for generated art first (wallParts[tier][part]) and otherwise draws a
// procedural version in that tier's palette — so art can land one part at a time.
import { Skia } from "@shopify/react-native-skia";
import { wallStageCovers, wallStages, wallParts, type WallPart, unitSprites } from "../../assets/manifest";
import { FLAGS } from "../../game/config/wall";
import type { Rect, WallLayout } from "../../game/wall/wallModel";
import type { Defender, FlagKind, World, WallTier } from "../../game/types";
import { hurtPaint, color, drawFrame, fill, fillRect, imagePaint, loopFrame, onceFrame, stroke, strokeRect, sx, sy, sz, wrect, type RenderCtx } from "../context";

type Palette = { body: string; dark: string; light: string; line: string; trim: string; roof: string };

export const PALETTES: Record<WallTier, Palette> = {
  0: { body: "#c08045", dark: "#82522a", light: "#e0a463", line: "#4a2c16", trim: "#8e6034", roof: "#b5562e" },
  1: { body: "#aaa59c", dark: "#6f6b65", light: "#d2cdc3", line: "#3e3a36", trim: "#8b8780", roof: "#5a7fb0" },
  2: { body: "#8f9aae", dark: "#566176", light: "#bcc6d8", line: "#2c3240", trim: "#c9a04a", roof: "#3a5594" },
  3: { body: "#f0c65a", dark: "#b8862a", light: "#ffe79a", line: "#6b4a10", trim: "#fff4c8", roof: "#d04a3a" },
};

function hasPart(ctx: RenderCtx, tier: WallTier, part: WallPart): boolean {
  const src = wallParts[tier][part];
  return Boolean(src && ctx.bank.get(src));
}

/**
 * Draws a generated part into world rect r. srcTop/srcBottom select a horizontal band of
 * the source image (0 = top, 1 = bottom), used to redraw a part's lower edge in front
 * of units standing "inside" it.
 */
function partImage(ctx: RenderCtx, tier: WallTier, part: WallPart, r: Rect, srcTop = 0, srcBottom = 1, alpha = 1): boolean {
  const src = wallParts[tier][part];
  const sheet = src ? ctx.bank.get(src) : undefined;
  if (!sheet) return false;
  const img = sheet.image;
  const ih = img.height();
  imagePaint.setAlphaf(alpha);
  ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, ih * srcTop, img.width(), ih * (srcBottom - srcTop)), wrect(ctx, r.x, r.y, r.w, r.h), imagePaint);
  imagePaint.setAlphaf(1);
  return true;
}

const LIP = 0.3; // lower share of a floor block redrawn in front of its defenders

function plinth(ctx: RenderCtx, L: WallLayout, p: Palette) {
  const r = L.plinth;
  if (partImage(ctx, L.tier, "plinth", { x: r.x - 2, y: 0, w: r.w + 4, h: r.h + 6 })) return;
  fillRect(ctx, r.x, r.y, r.w, r.h, p.dark);
  for (let x = r.x + 4; x < r.x + r.w - 8; x += 22) fillRect(ctx, x, r.y + 3, 18, r.h - 6, p.trim, 0.55);
  strokeRect(ctx, r.x, r.y, r.w, r.h, p.line);
}

function floorBody(ctx: RenderCtx, L: WallLayout, f: Rect, p: Palette, slotXs: number[]) {
  if (partImage(ctx, L.tier, "floor", f)) return; // art has its own windows
  {
    fillRect(ctx, f.x, f.y, f.w, f.h, p.body);
    if (L.tier === 0) {
      // Vertical planks with pegs.
      for (let x = f.x + 13; x < f.x + f.w; x += 13) fillRect(ctx, x, f.y, 2, f.h, p.dark, 0.7);
      fillRect(ctx, f.x, f.y + f.h * 0.55, f.w, 5, p.dark, 0.85);
    } else {
      // Masonry courses, offset every other row.
      const rowH = L.tier === 3 ? 16 : 13;
      let row = 0;
      for (let y = f.y; y < f.y + f.h; y += rowH, row++) {
        fillRect(ctx, f.x, y, f.w, 1.6, p.dark, 0.75);
        const off = row % 2 ? 0 : 12;
        for (let x = f.x + off; x < f.x + f.w; x += 24) fillRect(ctx, x, y, 1.6, rowH, p.dark, 0.6);
      }
      if (L.tier >= 2) fillRect(ctx, f.x, f.y + f.h - 8, f.w, 5, p.trim);
    }
    fillRect(ctx, f.x + f.w - 6, f.y, 6, f.h, p.light, 0.5);
    strokeRect(ctx, f.x, f.y, f.w, f.h, p.line);
  }
  // Embrasures (dark arched openings) the defenders stand in.
  for (const x of slotXs) {
    const ow = 40;
    const oh = 46;
    const ox = x - ow / 2;
    const oy = f.y + 10;
    const rr = Skia.RRectXY(wrect(ctx, ox, oy, ow, oh), sz(ctx, 14), sz(ctx, 14));
    ctx.canvas.drawRRect(rr, color(fill, "#2a1d14", 0.85));
    stroke.setStrokeWidth(Math.max(1, sz(ctx, 2)));
    ctx.canvas.drawRRect(rr, color(stroke, p.line));
  }
}

/** Front lip of a floor: drawn AFTER units so they look like they stand behind it. */
function floorLip(ctx: RenderCtx, L: WallLayout, f: Rect, p: Palette) {
  if (partImage(ctx, L.tier, "floor", { x: f.x, y: f.y, w: f.w, h: f.h * LIP }, 1 - LIP, 1)) return;
  fillRect(ctx, f.x, f.y, f.w, 20, p.body);
  fillRect(ctx, f.x, f.y + 17, f.w, 4, p.light, 0.8);
  strokeRect(ctx, f.x, f.y, f.w, 20, p.line);
}

function battlement(ctx: RenderCtx, L: WallLayout, p: Palette) {
  const r = L.battlement;
  if (partImage(ctx, L.tier, "battlement", { x: r.x - 4, y: r.y - 6, w: r.w + 8, h: r.h + 14 })) return;
  fillRect(ctx, r.x - 3, r.y, r.w + 6, 7, p.dark);
  strokeRect(ctx, r.x - 3, r.y, r.w + 6, 7, p.line);
  const n = Math.max(3, Math.round(r.w / 24));
  const mw = r.w / (n * 2 - 1);
  for (let i = 0; i < n; i++) {
    const x = r.x + i * 2 * mw;
    fillRect(ctx, x, r.y + 7, mw, r.h - 7, p.body);
    fillRect(ctx, x + mw - 3, r.y + 7, 3, r.h - 7, p.light, 0.5);
    strokeRect(ctx, x, r.y + 7, mw, r.h - 7, p.line);
    if (L.tier >= 2) fillRect(ctx, x, r.y + r.h - 3, mw, 3, p.trim);
  }
}

function gate(ctx: RenderCtx, w: World, L: WallLayout, p: Palette) {
  const g = L.gate!;
  const broken = w.gateHp <= 0;
  // Broken gate: the art fades to a ghost until it is repaired between waves.
  if (partImage(ctx, L.tier, "gate", { x: g.x - 12, y: 0, w: g.w + 20, h: g.h + 10 }, 0, 1, broken ? 0.3 : 1)) return;
  // Stone arch frame on the wall face, then the door.
  fillRect(ctx, g.x - 4, g.y, g.w + 6, g.h + 8, p.dark);
  strokeRect(ctx, g.x - 4, g.y, g.w + 6, g.h + 8, p.line);
  if (broken) {
    fillRect(ctx, g.x, g.y, g.w, 10, "#5b3a1e");
    fillRect(ctx, g.x + 4, g.y + 10, 6, 12, "#5b3a1e");
    return;
  }
  const hpRatio = L.gateMaxHp > 0 ? w.gateHp / L.gateMaxHp : 1;
  fillRect(ctx, g.x, g.y, g.w, g.h, L.tier >= 2 ? "#6b4a2a" : "#8a5a2c");
  for (let y = g.y + 10; y < g.y + g.h; y += 14) fillRect(ctx, g.x, y, g.w, 3, L.tier >= 1 ? "#4a4d55" : "#5b3a1e");
  fillRect(ctx, g.x + g.w * 0.25, g.y + g.h * 0.45, 4, 4, "#e8c24a");
  if (hpRatio < 0.5) fillRect(ctx, g.x + 3, g.y + g.h * 0.6, g.w - 6, 2.5, "#2a1a0e");
  if (hpRatio < 0.25) fillRect(ctx, g.x + 6, g.y + g.h * 0.3, 2.5, g.h * 0.4, "#2a1a0e");
  strokeRect(ctx, g.x, g.y, g.w, g.h, p.line);
}

function tower(ctx: RenderCtx, L: WallLayout, p: Palette, defenderInTower: Defender | undefined) {
  const t = L.tower!;
  if (hasPart(ctx, L.tier, "tower")) {
    // Tower art, the lookout standing in it, then the tower's lower part again in front.
    partImage(ctx, L.tier, "tower", t);
    const feet = t.y + t.h * 0.42;
    if (defenderInTower) drawDefender(ctx, defenderInTower, t.x + t.w / 2, feet, 70);
    partImage(ctx, L.tier, "tower", { x: t.x, y: t.y, w: t.w, h: t.h * 0.4 }, 0.6, 1);
    return;
  }
  // Posts + platform + roof. The tower defender is drawn between platform and rail.
  const platformY = t.y + 26;
  fillRect(ctx, t.x + 4, t.y, 7, t.h - 14, p.trim);
  fillRect(ctx, t.x + t.w - 11, t.y, 7, t.h - 14, p.trim);
  strokeRect(ctx, t.x + 4, t.y, 7, t.h - 14, p.line);
  strokeRect(ctx, t.x + t.w - 11, t.y, 7, t.h - 14, p.line);
  fillRect(ctx, t.x - 2, platformY - 6, t.w + 4, 8, p.dark);
  strokeRect(ctx, t.x - 2, platformY - 6, t.w + 4, 8, p.line);
  if (defenderInTower) drawDefender(ctx, defenderInTower, t.x + t.w / 2, platformY);
  fillRect(ctx, t.x - 2, platformY, t.w + 4, 12, p.body);
  strokeRect(ctx, t.x - 2, platformY, t.w + 4, 12, p.line);
  const roof = Skia.PathBuilder.Make();
  const top = t.y + t.h;
  roof.moveTo(sx(ctx, t.x - 8), sy(ctx, top - 16));
  roof.lineTo(sx(ctx, t.x + t.w / 2), sy(ctx, top + 18 + L.tier * 4));
  roof.lineTo(sx(ctx, t.x + t.w + 8), sy(ctx, top - 16));
  roof.close();
  ctx.canvas.drawPath(roof.build(), color(fill, p.roof));
  stroke.setStrokeWidth(Math.max(1, sz(ctx, 2)));
  ctx.canvas.drawPath(roof.build(), color(stroke, p.line));
}

/** Small vector glyph per buff, drawn centred on the pennant cloth. */
function flagIcon(ctx: RenderCtx, kind: FlagKind, cx: number, cy: number, c: string) {
  const r = 5;
  switch (kind) {
    case "attack": {
      const t = Skia.PathBuilder.Make();
      t.moveTo(sx(ctx, cx), sy(ctx, cy + r));
      t.lineTo(sx(ctx, cx - r * 0.8), sy(ctx, cy - r * 0.6));
      t.lineTo(sx(ctx, cx + r * 0.8), sy(ctx, cy - r * 0.6));
      t.close();
      ctx.canvas.drawPath(t.build(), color(fill, c));
      break;
    }
    case "haste": {
      const b = Skia.PathBuilder.Make();
      b.moveTo(sx(ctx, cx + r * 0.45), sy(ctx, cy + r));
      b.lineTo(sx(ctx, cx - r * 0.35), sy(ctx, cy + r * 0.1));
      b.lineTo(sx(ctx, cx + r * 0.1), sy(ctx, cy + r * 0.1));
      b.lineTo(sx(ctx, cx - r * 0.45), sy(ctx, cy - r));
      b.lineTo(sx(ctx, cx + r * 0.35), sy(ctx, cy - r * 0.1));
      b.lineTo(sx(ctx, cx - r * 0.1), sy(ctx, cy - r * 0.1));
      b.close();
      ctx.canvas.drawPath(b.build(), color(fill, c));
      break;
    }
    case "gold": {
      ctx.canvas.drawCircle(sx(ctx, cx), sy(ctx, cy), sz(ctx, r), color(fill, c));
      stroke.setStrokeWidth(Math.max(1, sz(ctx, 1)));
      ctx.canvas.drawCircle(sx(ctx, cx), sy(ctx, cy), sz(ctx, r * 0.55), color(stroke, FLAGS.gold.cloth));
      break;
    }
    case "valor": {
      stroke.setStrokeWidth(Math.max(1.5, sz(ctx, 2)));
      const cv = color(stroke, c);
      ctx.canvas.drawLine(sx(ctx, cx - r), sy(ctx, cy + r * 0.4), sx(ctx, cx), sy(ctx, cy - r * 0.5), cv);
      ctx.canvas.drawLine(sx(ctx, cx), sy(ctx, cy - r * 0.5), sx(ctx, cx + r), sy(ctx, cy + r * 0.4), cv);
      break;
    }
  }
}

/** Buff banner: a flat-vector pennant (no generated art) whose color + glyph show the active flag. */
function banner(ctx: RenderCtx, L: WallLayout, p: Palette, kind: FlagKind) {
  const x = L.tower ? L.tower.x + L.tower.w / 2 : L.width * 0.2;
  const base = L.tower ? L.tower.y + L.tower.h + 18 + L.tier * 4 : L.bodyTop + L.battlement.h;
  const poleH = 36;
  const def = FLAGS[kind];
  fillRect(ctx, x - 1.5, base, 3, poleH, "#5b3a1e");
  const wave = Math.sin(ctx.t * 5) * 3;
  const flag = Skia.PathBuilder.Make();
  flag.moveTo(sx(ctx, x + 1.5), sy(ctx, base + poleH));
  flag.quadTo(sx(ctx, x + 14), sy(ctx, base + poleH - 3 + wave), sx(ctx, x + 28), sy(ctx, base + poleH - 2 - wave));
  flag.lineTo(sx(ctx, x + 22), sy(ctx, base + poleH - 9));
  flag.lineTo(sx(ctx, x + 28), sy(ctx, base + poleH - 17 + wave));
  flag.quadTo(sx(ctx, x + 14), sy(ctx, base + poleH - 15 - wave), sx(ctx, x + 1.5), sy(ctx, base + poleH - 16));
  flag.close();
  ctx.canvas.drawPath(flag.build(), color(fill, def.cloth));
  stroke.setStrokeWidth(Math.max(1, sz(ctx, 1.5)));
  ctx.canvas.drawPath(flag.build(), color(stroke, p.line));
  flagIcon(ctx, kind, x + 13, base + poleH - 8.5 + wave * 0.3, def.icon);
}

export function drawDefender(ctx: RenderCtx, d: Defender, x: number, y: number, box = 92) {
  const sheet = unitSprites[d.kind];
  const attacking = d.attackTime < sheet.attack.duration;
  const strip = attacking ? sheet.attack : sheet.idle;
  const frame = attacking ? onceFrame(strip, d.attackTime) : loopFrame(strip, ctx.t + x * 0.01);
  if (!drawFrame(ctx, strip, frame, x, y - box * 0.13, box)) {
    ctx.canvas.drawCircle(sx(ctx, x), sy(ctx, y + 22), sz(ctx, 16), color(fill, "#f1c27d"));
  }
  if (d.level > 1) {
    const label = `${d.level}`;
    const fx = sx(ctx, x + 20);
    const fy = sy(ctx, y + 58);
    ctx.canvas.drawCircle(fx, fy - 4, 8, color(fill, "#3d513a"));
    color(fill, "#ffe27a");
    ctx.canvas.drawText(label, fx - (label.length > 1 ? 7 : 3.5), fy, fill, ctx.font);
  }
}

/**
 * Staged wall: one whole-fort image for the current floor count. Defenders are drawn on
 * top of it, and each floor's railing band is re-drawn from the same image (top floor
 * first) so defenders stand behind their own railing but in front of the floors above.
 */
function drawStagedWall(ctx: RenderCtx, w: World, L: WallLayout, p: Palette) {
  const st = L.stage!;
  const sheet = ctx.bank.get(wallStages[L.tier]![st.index]);
  const bySlot = new Map(w.defenders.map((d) => [d.slotId, d]));
  const flash = w.wallHitFlash > 0 ? Math.min(1, w.wallHitFlash * 6) : 0;
  if (!sheet) {
    fillRect(ctx, 0, 0, st.w, st.h, p.body);
  } else {
    const img = sheet.image;
    const src = Skia.XYWHRect(0, 0, img.width(), img.height());
    const dst = wrect(ctx, 0, 0, st.w, st.h);
    ctx.canvas.drawImageRect(img, src, dst, imagePaint);
    if (flash) {
      hurtPaint.setAlphaf(flash);
      ctx.canvas.drawImageRect(img, src, dst, hurtPaint);
    }
  }
  // Paint floor by floor from the TOP down: a floor's defenders, then that floor's
  // railing over their legs. Lower floors are nearer the viewer, so their defenders are
  // drawn after (in front of) the upper railings and never get their heads cut off.
  // The 망루 hut sits on the top floor, so its defender/cover belong to that floor.
  const topFloor = st.covers.reduce((m, c) => Math.max(m, c.floor), 0);
  const layerOf = (floor: number) => (floor < 0 ? topFloor : floor);
  for (let f = topFloor; f >= 0; f--) {
    for (const s of L.slots) {
      if (layerOf(s.floor) !== f) continue;
      const d = bySlot.get(s.id);
      if (d) drawDefender(ctx, d, s.x, s.y, s.floor < 0 ? 80 : 88);
    }
    for (const c of st.covers) {
      if (layerOf(c.floor) !== f || c.floor < 0) continue;
      // Prefer the front-railing cut-out (gaps transparent); fall back to the raw band.
      const cutSrc = wallStageCovers[L.tier]?.[st.index]?.[c.floor];
      const cut = cutSrc !== undefined ? ctx.bank.get(cutSrc) : undefined;
      const dst = wrect(ctx, c.rect.x, c.rect.y, c.rect.w, c.rect.h);
      if (cut) {
        const ci = cut.image;
        ctx.canvas.drawImageRect(ci, Skia.XYWHRect(0, 0, ci.width(), ci.height()), dst, imagePaint);
      } else if (sheet) {
        const img = sheet.image;
        const [l, r, b, t] = c.src;
        ctx.canvas.drawImageRect(img, Skia.XYWHRect(l, img.height() - t, r - l, t - b), dst, imagePaint);
      }
    }
  }
  if (L.flagKind) banner(ctx, L, p, L.flagKind);
}

export function drawWall(ctx: RenderCtx, w: World) {
  const L = w.layout;
  const p = PALETTES[L.tier];
  if (L.stage && wallStages[L.tier]) {
    drawStagedWall(ctx, w, L, p);
    return;
  }
  const bySlot = new Map(w.defenders.map((d) => [d.slotId, d]));
  const floorSlots = (floor: number) => L.slots.filter((s) => s.floor === floor);

  // Back to front: plinth → floors (body + openings) → units → lips → battlement → facilities.
  plinth(ctx, L, p);
  L.floors.forEach((f, i) => floorBody(ctx, L, f, p, floorSlots(i).map((s) => s.x)));
  for (const s of L.slots) {
    if (s.floor < 0) continue;
    const d = bySlot.get(s.id);
    if (d) drawDefender(ctx, d, s.x, s.y);
  }
  L.floors.forEach((f) => floorLip(ctx, L, f, p));
  battlement(ctx, L, p);
  if (L.tower) tower(ctx, L, p, bySlot.get("tower"));
  if (L.flagKind) banner(ctx, L, p, L.flagKind);
  if (L.gate) gate(ctx, w, L, p);

  if (w.wallHitFlash > 0) {
    ctx.canvas.drawRect(wrect(ctx, 0, 0, L.width, L.bodyTop + L.battlement.h), color(fill, "#ff5040", w.wallHitFlash * 1.6));
  }
}

/** Empty-slot markers shown while the placement UI is open. */
export function drawSlotMarkers(ctx: RenderCtx, w: World, selected: string | null) {
  for (const s of w.layout.slots) {
    const has = Boolean(w.save.slots[s.id]);
    const isSel = s.id === selected;
    if (has && !isSel) continue;
    const cx = sx(ctx, s.x);
    const cy = sy(ctx, s.y + 30);
    const pulse = 1 + Math.sin(ctx.t * 6) * 0.08;
    ctx.canvas.drawCircle(cx, cy, sz(ctx, 15) * pulse, color(fill, isSel ? "#ffe27a" : "#ffffff", isSel ? 0.7 : 0.35));
    stroke.setStrokeWidth(2);
    ctx.canvas.drawCircle(cx, cy, sz(ctx, 15) * pulse, color(stroke, isSel ? "#e9aa3a" : "#ffffff", 0.9));
    if (!has) {
      stroke.setStrokeWidth(3);
      color(stroke, "#3d513a");
      const a = sz(ctx, 7);
      ctx.canvas.drawLine(cx - a, cy, cx + a, cy, stroke);
      ctx.canvas.drawLine(cx, cy - a, cx, cy + a, stroke);
    }
  }
}
