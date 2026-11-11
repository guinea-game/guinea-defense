import { Skia } from "@shopify/react-native-skia";
import { monsterSprites, projectileSprites, unitSprites } from "../../assets/manifest";
import type { Knight, Monster, Projectile, World } from "../../game/types";
import { color, drawFrame, fill, flashPaint, imagePaint, loopFrame, onceFrame, slowPaint, stroke, sx, sy, sz, type RenderCtx } from "../context";

const BOX_SCALE = 1.05; // sprite frame box relative to the monster's logical size

function shadow(ctx: RenderCtx, x: number, w: number, alpha = 0.22) {
  ctx.canvas.drawOval(Skia.XYWHRect(sx(ctx, x - w / 2), sy(ctx, 0) - sz(ctx, 4), sz(ctx, w), sz(ctx, 8)), color(fill, "#2a1a0e", alpha));
}

function hpBar(ctx: RenderCtx, x: number, y: number, width: number, ratio: number, boss: boolean) {
  const w = sz(ctx, width);
  const h = boss ? 7 : 5;
  const left = sx(ctx, x) - w / 2;
  const top = sy(ctx, y);
  ctx.canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(left - 1.5, top - 1.5, w + 3, h + 3), 3, 3), color(fill, "#2a1d14", 0.85));
  ctx.canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(left, top, Math.max(0, w * ratio), h), 2, 2), color(fill, boss ? "#e8473a" : ratio > 0.5 ? "#7bd24a" : ratio > 0.25 ? "#f2c23a" : "#e8473a"));
}

function drawMonster(ctx: RenderCtx, m: Monster) {
  const sheet = monsterSprites[m.kind];
  const box = m.size * BOX_SCALE;
  const lungeX = m.lunge * (m.boss ? 18 : 10);
  const x = m.x - lungeX;
  let y = m.y;
  let strip = sheet.idle;
  let frame = 0;
  let squash = 1;
  let alpha: number | undefined;
  if (m.state === "die") {
    strip = sheet.die;
    frame = onceFrame(strip, m.stateTime);
    alpha = Math.max(0, 1 - Math.max(0, m.stateTime - 0.35) / 0.2);
  } else if (m.hitPose > 0) {
    strip = sheet.hit;
    frame = onceFrame(strip, 0.22 - m.hitPose);
  } else {
    frame = loopFrame(strip, ctx.t + m.phase);
    if (m.state === "walk") {
      // Hop-walk: idle art plus a bounce and a squash on landing.
      const hop = Math.abs(Math.sin(ctx.t * (m.flying ? 6 : 9) + m.phase));
      y += hop * (m.boss ? 5 : 6);
      squash = 1 - (1 - hop) * 0.06;
    }
  }
  if (m.flying) y += Math.sin(ctx.t * 3 + m.phase) * 6;
  else shadow(ctx, m.x, m.size * 0.8);

  const paint = m.slowTime > 0 ? slowPaint : imagePaint;
  const ok = drawFrame(ctx, strip, frame, x, y - box * 0.05, box, { squashY: squash, alpha, paint });
  if (!ok) ctx.canvas.drawCircle(sx(ctx, x), sy(ctx, y + m.size / 2), sz(ctx, m.size / 2), color(fill, "#d97a3a"));
  if (m.hitFlash > 0 && m.state !== "die") {
    drawFrame(ctx, strip, frame, x, y - box * 0.05, box, { squashY: squash, paint: flashPaint, alpha: Math.min(1, m.hitFlash / 0.12) * 0.85 });
  }
  if (m.state !== "die" && (m.hp < m.maxHp || m.boss)) {
    hpBar(ctx, m.x, y + m.size * (m.boss ? 1.12 : 1.05), m.boss ? 110 : 40, m.hp / m.maxHp, m.boss);
  }
}

function drawKnight(ctx: RenderCtx, k: Knight) {
  if (k.state === "dead") return;
  const sheet = unitSprites.knight;
  const attacking = k.attackTime < sheet.attack.duration;
  const strip = attacking ? sheet.attack : (sheet.walk && (k.state === "walk" || k.state === "return") ? sheet.walk : sheet.idle);
  const frame = attacking ? onceFrame(strip, k.attackTime) : loopFrame(strip, ctx.t + k.id);
  const moving = k.state === "walk" || k.state === "return";
  const bob = moving && !sheet.walk ? Math.abs(Math.sin(ctx.t * 12 + k.id)) * 4 : 0;
  shadow(ctx, k.x, 40);
  drawFrame(ctx, strip, frame, k.x, bob - 10, 96, { flip: k.state === "return" });
  if (k.hitFlash > 0) drawFrame(ctx, strip, frame, k.x, bob - 10, 96, { paint: flashPaint, alpha: 0.8, flip: k.state === "return" });
  if (k.hp < k.maxHp) hpBar(ctx, k.x, 74, 34, k.hp / k.maxHp, false);
}

function drawProjectile(ctx: RenderCtx, p: Projectile) {
  const c = ctx.canvas;
  const x = sx(ctx, p.x);
  const y = sy(ctx, p.y);
  const ang = Math.atan2(-p.vy, p.vx); // screen-space angle
  switch (p.kind) {
    case "arrow":
    case "bolt": {
      const len = sz(ctx, p.kind === "bolt" ? 30 : 24);
      c.save();
      c.translate(x, y);
      c.rotate((ang * 180) / Math.PI, 0, 0);
      stroke.setStrokeWidth(Math.max(1.5, sz(ctx, p.kind === "bolt" ? 3.5 : 2.5)));
      c.drawLine(-len, 0, 0, 0, color(stroke, "#6b4423"));
      const head = Skia.PathBuilder.Make();
      head.moveTo(sz(ctx, 7), 0);
      head.lineTo(-sz(ctx, 2), -sz(ctx, 4));
      head.lineTo(-sz(ctx, 2), sz(ctx, 4));
      head.close();
      c.drawPath(head.build(), color(fill, "#c9ccd2"));
      color(fill, p.crit ? "#ffcf3a" : "#e8473a");
      c.drawRect(Skia.XYWHRect(-len, -sz(ctx, 3), sz(ctx, 7), sz(ctx, 2)), fill);
      c.drawRect(Skia.XYWHRect(-len, sz(ctx, 1), sz(ctx, 7), sz(ctx, 2)), fill);
      c.restore();
      break;
    }
    case "cannonball":
    case "bigShell": {
      const r = sz(ctx, p.kind === "bigShell" ? 11 : 7.5);
      c.drawCircle(x, y, r, color(fill, "#2b2d33"));
      c.drawCircle(x - r * 0.35, y - r * 0.35, r * 0.35, color(fill, "#8b9099"));
      // Spark trail.
      c.drawCircle(x - Math.cos(ang) * r * 1.6, y - Math.sin(ang) * r * 1.6, r * 0.45, color(fill, "#ffb347", 0.8));
      break;
    }
    case "orb": {
      const strip = projectileSprites.orb;
      if (!strip || !drawFrame(ctx, strip, loopFrame(strip, ctx.t), p.x, p.y - 22, 44, { rotate: (ang * 180) / Math.PI })) {
        c.drawCircle(x, y, sz(ctx, 8), color(fill, "#b57bff"));
        c.drawCircle(x, y, sz(ctx, 4), color(fill, "#ffffff"));
      }
      break;
    }
  }
}

export function drawActors(ctx: RenderCtx, w: World) {
  // Walkers sorted so the ones nearer the wall render on top of the crowd behind them.
  const ground = w.monsters.filter((m) => !m.flying).sort((a, b) => b.x - a.x || a.id - b.id);
  for (const m of ground) drawMonster(ctx, m);
  for (const k of w.knights) drawKnight(ctx, k);
  for (const m of w.monsters) if (m.flying) drawMonster(ctx, m);
  for (const p of w.projectiles) drawProjectile(ctx, p);
}
