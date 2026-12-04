// The mine, painted in world coordinates under the grass so it moves and scales with the
// castle. Both underground views show this same mine; only the camera differs.
import { Skia } from "@shopify/react-native-skia";
import { mineArt, minerSprite, mineRock, mineRoom } from "../../assets/manifest";
import { MINE_FLOORS, MINE_PITCH, MINE_REAL } from "../../game/config/mine";
import { miners, type Miner } from "../../game/engine/mine";
import type { World } from "../../game/types";
import { color, drawFrame, fill, imagePaint, loopFrame, stroke, sx, type RenderCtx } from "../context";

const ROOM_CAP = 99; // px of room.webp that form each end; the next ROOM_MID px repeat between them
const ROOM_MID = 192;
const FLOOR_LINE = 0.15; // where things stand inside the room art, from its bottom
const CEILING = 0.15;
const ONCE = new Set(["entrance", "banner"]); // landmarks that aren't repeated along the floor

/** Draws source columns [from, from + width) of an image into a world-x span of one floor. */
function span(ctx: RenderCtx, src: number, from: number, width: number, x: number, w: number, top: number, h: number) {
  const img = ctx.bank.get(src)?.image;
  if (!img) return;
  const left = sx(ctx, x);
  const screenW = w * ctx.cam.zoom;
  if (left > ctx.vp.width || left + screenW < 0) return;
  ctx.canvas.drawImageRect(img, Skia.XYWHRect(from, 0, width, img.height()), Skia.XYWHRect(left, top, screenW + 0.5, h), imagePaint);
}

function room(ctx: RenderCtx, top: number, h: number) {
  const img = ctx.bank.get(mineRoom)?.image;
  if (!img) return;
  const k = MINE_REAL.roomH / img.height(); // world units per source px
  const cap = ROOM_CAP * k;
  const inner = MINE_REAL.length - cap * 2;
  const count = Math.max(1, Math.round(inner / (ROOM_MID * k)));
  span(ctx, mineRoom, 0, ROOM_CAP, MINE_REAL.x, cap, top, h);
  for (let i = 0; i < count; i++) span(ctx, mineRoom, ROOM_CAP, ROOM_MID, MINE_REAL.x + cap + (i * inner) / count, inner / count, top, h);
  span(ctx, mineRoom, img.width() - ROOM_CAP, ROOM_CAP, MINE_REAL.x + cap + inner, cap, top, h);
}

function rock(ctx: RenderCtx, top: number, h: number) {
  const img = ctx.bank.get(mineRock)?.image;
  if (!img) return;
  const tile = (img.width() / img.height()) * MINE_REAL.roomH;
  for (let at = 0; at < MINE_REAL.length; at += tile) {
    const w = Math.min(tile, MINE_REAL.length - at);
    span(ctx, mineRock, 0, (img.width() * w) / tile, MINE_REAL.x + at, w, top, h);
  }
}

const MINER_BOX = 80; // sprite frame size in world units
const MINER_FEET = 19 / 160; // empty space under the feet in the miner's frame
const MINER_SLOTS = [0.09, 0.2, 0.31, 0.42]; // along the floor, within the first screen of the real-size view

/** One miner at work: the guinea, a pick swinging at a rock heap, sparks and the gold earned. */
function miner(ctx: RenderCtx, m: Miner, floorTop: number) {
  const z = ctx.cam.zoom;
  const x = MINE_REAL.x + MINE_REAL.length * MINER_SLOTS[m.slot];
  const floorY = floorTop + MINE_REAL.roomH * z * (1 - FLOOR_LINE);
  if (sx(ctx, x + 80) < 0 || sx(ctx, x - 60) > ctx.vp.width) return;
  const worldY = (ctx.cam.groundY - floorY) / z; // drawFrame works in height above the ground line

  const rocks = ctx.bank.get(mineArt.rocks.src)?.image;
  if (rocks) {
    const h = 24 * z;
    const w = h * mineArt.rocks.aspect;
    ctx.canvas.drawImageRect(rocks, Skia.XYWHRect(0, 0, rocks.width(), rocks.height()), Skia.XYWHRect(sx(ctx, x + 40) - w / 2, floorY - h, w, h), imagePaint);
  }
  drawFrame(ctx, minerSprite, loopFrame(minerSprite, ctx.t + m.slot * 0.2), x, worldY - MINER_BOX * MINER_FEET, MINER_BOX);

  // the pick: lifted slowly, brought down fast so it lands as the swing wraps to 0
  const s = m.swing;
  const angle = s < 0.12 ? 100 : s < 0.82 ? 100 - ((s - 0.12) / 0.7) * 135 : -35 + ((s - 0.82) / 0.18) * 135;
  ctx.canvas.save();
  ctx.canvas.translate(sx(ctx, x + 18), floorY - 22 * z);
  ctx.canvas.rotate(angle, 0, 0);
  stroke.setStrokeWidth(4 * z);
  ctx.canvas.drawLine(0, 0, 0, -26 * z, color(stroke, "#a86b35"));
  const head = Skia.PathBuilder.Make();
  head.moveTo(-13 * z, -21 * z);
  head.quadTo(0, -34 * z, 13 * z, -21 * z);
  const built = head.build();
  stroke.setStrokeWidth(6.5 * z);
  ctx.canvas.drawPath(built, color(stroke, "#2c2226"));
  stroke.setStrokeWidth(3.5 * z);
  ctx.canvas.drawPath(built, color(stroke, "#cfd4dc"));
  ctx.canvas.restore();

  if (s < 0.4) {
    const k = s / 0.4;
    if (k < 0.4) {
      for (let i = 0; i < 4; i++) {
        const a = -0.4 - i * 0.75;
        const r = (6 + k * 36) * z;
        ctx.canvas.drawCircle(sx(ctx, x + 40) + Math.cos(a) * r, floorY - 20 * z + Math.sin(a) * r, 2.4 * z, color(fill, "#ffd95a", 1 - k));
      }
    }
    const ty = floorY - (50 + k * 26) * z;
    const text = `+${m.yield}`;
    const tx = sx(ctx, x + 32);
    stroke.setStrokeWidth(3);
    ctx.canvas.drawText(text, tx, ty, color(stroke, "#3a2208", 1 - k * k), ctx.font);
    ctx.canvas.drawText(text, tx, ty, color(fill, "#ffe27a", 1 - k * k), ctx.font);
  }
}

function label(ctx: RenderCtx, text: string, y: number) {
  const x = Math.max((ctx.vp.leftInset ?? 0) + 12, sx(ctx, MINE_REAL.x) + 14);
  stroke.setStrokeWidth(3.5);
  ctx.canvas.drawText(text, x, y, color(stroke, "#241208"), ctx.font);
  ctx.canvas.drawText(text, x, y, color(fill, "#fff1d6"), ctx.font);
}

export function drawMine(ctx: RenderCtx, w: World) {
  if (!ctx.vp.underground) return;
  const z = ctx.cam.zoom;
  const h = MINE_REAL.roomH * z;
  const depth = w.save.mine.depth;
  const crew = miners(w.save, w.time);
  MINE_FLOORS.forEach((floor, i) => {
    const top = ctx.cam.floorY + (MINE_REAL.top + i * MINE_PITCH) * z;
    if (top > ctx.vp.height + (ctx.vp.floorDepth ?? 0) || top + h < 0) return;
    if (i < depth) {
      room(ctx, top, h);
      // the floor's props twice over, so the long gallery stays furnished
      for (let half = 0; half < 2; half++) {
        for (const p of floor.props) {
          if (half && ONCE.has(p.art)) continue;
          const art = mineArt[p.art];
          const img = ctx.bank.get(art.src)?.image;
          if (!img) continue;
          const ph = h * p.h;
          const pw = ph * art.aspect;
          const cx = sx(ctx, MINE_REAL.x + ((half + p.x) / 2) * MINE_REAL.length);
          const py = p.hang ? top + h * CEILING : top + h * (1 - FLOOR_LINE) - ph;
          ctx.canvas.drawImageRect(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(cx - pw / 2, py, pw, ph), imagePaint);
        }
      }
      for (const m of crew) if (m.floor === i) miner(ctx, m, top);
    } else {
      rock(ctx, top, h);
      if (i > depth) ctx.canvas.drawRect(Skia.XYWHRect(sx(ctx, MINE_REAL.x), top, MINE_REAL.length * z, h), color(fill, "#140804", 0.55));
    }
    label(ctx, `${i + 1}층 · ${i <= depth ? floor.name : "???"}`, top + 18);
  });
}
