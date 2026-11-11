import { critMul, damageMonster, isAlive, monsterCenterY, rollCrit, splashDamage, addEffect } from "./combat";
import { TARGETABLE_DISTANCE } from "./world";
import type { Monster, Projectile, ProjectileKind, World } from "../types";

const GRAVITY: Record<ProjectileKind, number> = {
  arrow: 520,
  cannonball: 820,
  bigShell: 760,
  orb: 0,
  bolt: 60,
};

type FireOpts = {
  kind: ProjectileKind;
  fromX: number;
  fromY: number;
  target: Monster;
  speed: number;
  damage: number;
  splash: number;
  canHitFlying: boolean;
  slow?: { factor: number; time: number };
};

/** Fires a projectile that leads the target and arcs to land on it. */
export function fire(w: World, o: FireOpts) {
  const crit = rollCrit();
  const g = GRAVITY[o.kind];
  const ty = monsterCenterY(o.target);
  const dist = Math.abs(o.target.x - o.fromX);
  const t = Math.max(0.25, dist / o.speed);
  const moving = o.target.state === "walk" ? o.target.speed * (o.target.slowTime > 0 ? o.target.slowFactor : 1) : 0;
  const tx = o.target.x - moving * t;
  const p: Projectile = {
    id: w.nextId++,
    kind: o.kind,
    x: o.fromX,
    y: o.fromY,
    vx: (tx - o.fromX) / t,
    vy: (ty - o.fromY) / t + 0.5 * g * t,
    gravity: g,
    damage: o.damage * critMul(crit),
    splash: o.splash,
    targetId: o.kind === "orb" ? o.target.id : undefined,
    slow: o.slow,
    canHitFlying: o.canHitFlying,
    life: o.kind === "orb" ? 4 : t * 1.8 + 0.5,
    crit,
  };
  if (o.kind === "orb") {
    p.vx = o.speed;
    p.vy = 120;
  }
  w.projectiles.push(p);
  w.events.push({ type: "shoot", kind: o.kind });
}

function overlaps(p: Projectile, m: Monster, pad = 0) {
  return Math.abs(p.x - m.x) < m.size * 0.32 + pad && Math.abs(p.y - monsterCenterY(m)) < m.size * 0.42 + pad;
}

function explode(w: World, p: Projectile) {
  splashDamage(w, p.x, Math.max(p.y, 10), p.splash, p.damage, p.crit, p.canHitFlying);
  addEffect(w, "explosion", p.x, Math.max(p.y, 8), 0.6, p.kind === "bigShell" ? 1.6 : 1.1);
  w.shake = Math.max(w.shake, p.kind === "bigShell" ? 0.3 : 0.14);
  w.events.push({ type: "explode" });
}

export function stepProjectiles(w: World, dt: number) {
  const keep: Projectile[] = [];
  for (const p of w.projectiles) {
    p.life -= dt;
    if (p.kind === "orb") {
      let target = w.monsters.find((m) => m.id === p.targetId && isAlive(m));
      if (!target) {
        target = w.monsters.find((m) => isAlive(m) && m.x < w.layout.frontX + TARGETABLE_DISTANCE);
        p.targetId = target?.id;
      }
      if (target) {
        const dx = target.x - p.x;
        const dy = monsterCenterY(target) - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const speed = 360;
        // Steer: blend current heading toward the target.
        const k = Math.min(1, dt * 6);
        p.vx += ((dx / len) * speed - p.vx) * k;
        p.vy += ((dy / len) * speed - p.vy) * k;
      }
    } else {
      p.vy -= p.gravity * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    let consumed = false;
    for (const m of w.monsters) {
      if (!isAlive(m) || (m.flying && !p.canHitFlying)) continue;
      if (!overlaps(p, m, p.kind === "orb" ? 6 : 0)) continue;
      if (p.splash > 0) {
        explode(w, p);
      } else {
        damageMonster(w, m, p.damage, p.crit, p.kind === "bolt" ? 30 : 12);
        if (p.slow) {
          m.slowTime = p.slow.time;
          m.slowFactor = p.slow.factor;
        }
        addEffect(w, p.kind === "orb" ? "magicHit" : "hit", p.x, p.y, 0.4, p.kind === "orb" ? 0.9 : 0.6);
      }
      consumed = true;
      break;
    }
    if (!consumed && p.y <= 0) {
      if (p.splash > 0) explode(w, p);
      else addEffect(w, "dust", p.x, 0, 0.35, 0.5);
      consumed = true;
    }
    if (!consumed && p.life > 0) keep.push(p);
  }
  w.projectiles = keep;
}
