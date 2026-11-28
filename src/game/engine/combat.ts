import { CRIT_CHANCE, CRIT_MUL } from "../config/units";
import { TARGETABLE_DISTANCE } from "./world";
import { checkpointFor } from "../config/waves";
import { MONSTERS } from "../config/monsters";
import type { EffectKind, Monster, World } from "../types";

export const HIT_FLASH = 0.12;
export const DIE_TIME = 0.55;

export function addEffect(w: World, kind: EffectKind, x: number, y: number, duration: number, scale = 1) {
  w.effects.push({ id: w.nextId++, kind, x, y, t: 0, duration, scale });
}

export function addText(w: World, x: number, y: number, text: string, color: string, big = false) {
  w.texts.push({ id: w.nextId++, x: x + (Math.random() - 0.5) * 14, y, t: 0, text, color, big });
}

export function rollCrit(): boolean {
  return Math.random() < CRIT_CHANCE;
}

export function critMul(crit: boolean) {
  return crit ? CRIT_MUL : 1;
}

export function monsterCenterY(m: Monster) {
  return m.y + m.size * 0.42;
}

export function isAlive(m: Monster) {
  return m.state !== "die";
}

export function damageMonster(w: World, m: Monster, raw: number, crit: boolean, knock = 0) {
  if (!isAlive(m)) return;
  const dmg = Math.max(1, Math.round(raw - m.armor));
  m.hp -= dmg;
  m.hitFlash = HIT_FLASH;
  if (!m.boss) m.hitPose = 0.22;
  m.knockback += m.boss ? knock * 0.15 : knock;
  addText(w, m.x, m.y + m.size * 0.9, crit ? `${dmg}!` : `${dmg}`, crit ? "#ffcf3a" : "#ffffff", crit);
  w.events.push({ type: "hit", crit });
  if (m.hp <= 0) killMonster(w, m);
}

function killMonster(w: World, m: Monster) {
  m.hp = 0;
  m.state = "die";
  m.stateTime = 0;
  const reward = Math.round(m.reward * w.layout.goldMul);
  w.save.gold += reward;
  w.dirty = true;
  addEffect(w, "coin", m.x, monsterCenterY(m), 0.9);
  addText(w, m.x, m.y + m.size + 12, `+${reward}G`, "#ffd75e");
  w.events.push({ type: "kill", gold: reward });
  const drop = MONSTERS[m.kind].drop;
  if (drop && Math.random() < drop.chance) {
    const qty = drop.qty[0] + Math.floor(Math.random() * (drop.qty[1] - drop.qty[0] + 1));
    w.save.ingredients[drop.kind] += qty;
    w.dirty = true;
    w.events.push({ type: "drop", kind: drop.kind, qty });
  }
  if (m.boss) {
    addEffect(w, "bossBurst", m.x, monsterCenterY(m), 0.95, 2);
    w.shake = Math.max(w.shake, 0.5);
    w.events.push({ type: "bossDefeated" });
  }
}

export function damageWall(w: World, raw: number) {
  if (w.phase === "defeated") return;
  const dmg = Math.max(1, Math.round(raw - w.layout.armor));
  if (w.gateHp > 0) {
    w.gateHp = Math.max(0, w.gateHp - dmg);
  } else {
    w.wallHp = Math.max(0, w.wallHp - dmg);
  }
  w.wallHitFlash = 0.15;
  w.shake = Math.max(w.shake, 0.12);
  w.events.push({ type: "wallHit" });
  if (w.wallHp <= 0) {
    w.phase = "defeated";
    w.phaseTime = 0;
    const checkpoint = checkpointFor(w.wave);
    w.save.checkpointWave = checkpoint;
    w.dirty = true;
    w.events.push({ type: "defeated", wave: w.wave, checkpoint });
  }
}

/** Area damage centred on (x, y). */
export function splashDamage(w: World, x: number, y: number, radius: number, raw: number, crit: boolean, hitsFlying: boolean) {
  for (const m of w.monsters) {
    if (!isAlive(m) || (m.flying && !hitsFlying)) continue;
    const dx = m.x - x;
    const dy = monsterCenterY(m) - y;
    const reach = radius + m.size * 0.3;
    if (dx * dx + dy * dy <= reach * reach) damageMonster(w, m, raw, crit, 70);
  }
}

/** Closest living monster to the wall within [minX, maxX]. */
export function frontMostTarget(w: World, fromX: number, range: number, hitsFlying: boolean): Monster | null {
  let best: Monster | null = null;
  for (const m of w.monsters) {
    if (!isAlive(m) || (m.flying && !hitsFlying)) continue;
    if (m.x - fromX > range) continue;
    // Off-screen spawners are not targetable until they walk in.
    if (m.x > w.layout.frontX + TARGETABLE_DISTANCE) continue;
    if (!best || m.x < best.x) best = m;
  }
  return best;
}
