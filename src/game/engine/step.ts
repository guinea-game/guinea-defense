import { MONSTERS } from "../config/monsters";
import { KNIGHT, RANGED, levelMul } from "../config/units";
import { DEFEATED_TIME, PREP_TIME, buildWave, isBossWave, waveDamageMul, waveHpMul, waveReward } from "../config/waves";
import { DIE_TIME, addEffect, addText, critMul, damageMonster, damageWall, frontMostTarget, isAlive, rollCrit } from "./combat";
import { stepMine } from "./mine";
import { fire, stepProjectiles } from "./projectiles";
import { SPAWN_DISTANCE, knightHomeX } from "./world";
import type { Knight, Monster, MonsterKind, World } from "../types";

export const FIXED_DT = 1 / 60;

export function step(w: World, dt: number) {
  if (w.paused) return;
  w.time += dt;
  w.phaseTime += dt;
  stepPhase(w, dt);
  stepMonsters(w, dt);
  stepDefenders(w, dt);
  stepKnights(w, dt);
  stepProjectiles(w, dt);
  stepFx(w, dt);
  stepMine(w, dt);
}

// ── waves ────────────────────────────────────────────────────────────────────

function startWave(w: World) {
  w.phase = "fighting";
  w.phaseTime = 0;
  w.waveTime = 0;
  w.spawnQueue = buildWave(w.wave);
  w.events.push({ type: "waveStart", wave: w.wave, boss: isBossWave(w.wave) });
}

/** Leaves the "cleared" phase once the player presses 다음 웨이브. */
export function advanceWave(w: World): boolean {
  if (w.phase !== "cleared") return false;
  w.wave += 1;
  w.phase = "prep";
  w.phaseTime = 0;
  // Between waves: gate fully repaired, wall patched up a bit.
  w.gateHp = w.layout.gateMaxHp;
  w.wallHp = Math.min(w.layout.maxHp, w.wallHp + w.layout.maxHp * 0.35);
  return true;
}

function spawnMonster(w: World, kind: MonsterKind) {
  const def = MONSTERS[kind];
  const hp = Math.round(def.hp * waveHpMul(w.wave));
  const m: Monster = {
    id: w.nextId++,
    kind,
    x: w.layout.frontX + SPAWN_DISTANCE + Math.random() * 30,
    y: def.flying ? 80 + Math.random() * 70 : 0,
    hp,
    maxHp: hp,
    speed: def.speed * (0.92 + Math.random() * 0.16),
    damage: def.damage * waveDamageMul(w.wave),
    armor: def.armor + Math.floor(w.wave / 10),
    attackInterval: def.attackInterval,
    attackTimer: 0.3,
    reward: Math.round(def.reward * (1 + (w.wave - 1) * 0.06)),
    size: def.size,
    flying: def.flying,
    boss: def.boss,
    state: "walk",
    stateTime: 0,
    hitFlash: 0,
    hitPose: 0,
    knockback: 0,
    slowTime: 0,
    slowFactor: 1,
    lunge: 0,
    phase: Math.random() * Math.PI * 2,
  };
  w.monsters.push(m);
  if (def.boss) {
    w.events.push({ type: "bossAppear", kind });
    w.shake = Math.max(w.shake, 0.35);
  }
}

function stepPhase(w: World, dt: number) {
  switch (w.phase) {
    case "prep":
      if (w.phaseTime >= PREP_TIME) startWave(w);
      break;
    case "fighting": {
      w.waveTime += dt;
      while (w.spawnQueue.length && w.spawnQueue[0].at <= w.waveTime) {
        spawnMonster(w, w.spawnQueue.shift()!.kind);
      }
      if (!w.spawnQueue.length && !w.monsters.some(isAlive)) {
        const reward = Math.round(waveReward(w.wave) * w.layout.goldMul);
        w.save.gold += reward;
        w.save.bestWave = Math.max(w.save.bestWave, w.wave);
        if (isBossWave(w.wave)) w.save.checkpointWave = w.wave + 1;
        w.dirty = true;
        w.phase = "cleared";
        w.phaseTime = 0;
        w.events.push({ type: "waveCleared", wave: w.wave, reward });
      }
      break;
    }
    case "cleared":
      // Waits here until the player presses "다음 웨이브" — see advanceWave().
      break;
    case "defeated":
      if (w.phaseTime >= DEFEATED_TIME) {
        w.wave = w.save.checkpointWave;
        w.monsters = [];
        w.projectiles = [];
        w.spawnQueue = [];
        w.wallHp = w.layout.maxHp;
        w.gateHp = w.layout.gateMaxHp;
        for (const k of w.knights) {
          k.state = "walk";
          k.hp = k.maxHp;
          k.x = w.layout.frontX - 10;
        }
        w.phase = "prep";
        w.phaseTime = 0;
      }
      break;
  }
}

// ── monsters ─────────────────────────────────────────────────────────────────

function blockingKnight(w: World, m: Monster): Knight | null {
  if (m.flying) return null;
  for (const k of w.knights) {
    if (k.state === "dead") continue;
    if (Math.abs(m.x - m.size * 0.3 - k.x) < 24) return k;
  }
  return null;
}

function stepMonsters(w: World, dt: number) {
  const frontX = w.layout.frontX;
  for (const m of w.monsters) {
    m.stateTime += dt;
    m.hitFlash = Math.max(0, m.hitFlash - dt);
    m.hitPose = Math.max(0, m.hitPose - dt);
    m.lunge = Math.max(0, m.lunge - dt * 4);
    if (m.state === "die") continue;
    if (m.slowTime > 0) {
      m.slowTime -= dt;
      if (m.slowTime <= 0) m.slowFactor = 1;
    }
    if (m.knockback > 0) {
      m.x += m.knockback * dt * 4;
      m.knockback = Math.max(0, m.knockback - m.knockback * dt * 6 - dt * 20);
    }

    const knight = blockingKnight(w, m);
    const atWall = m.x - m.size * 0.3 <= frontX;
    if (knight || atWall) {
      if (m.state !== "attack") {
        m.state = "attack";
        m.stateTime = 0;
      }
      if (atWall) m.x = Math.max(m.x, frontX + m.size * 0.3);
      m.attackTimer -= dt;
      if (m.attackTimer <= 0) {
        m.attackTimer = m.attackInterval;
        m.lunge = 1;
        if (knight) damageKnight(w, knight, m.damage);
        else damageWall(w, m.damage);
      }
    } else {
      if (m.state !== "walk") {
        m.state = "walk";
        m.stateTime = 0;
      }
      m.x -= m.speed * (m.slowTime > 0 ? m.slowFactor : 1) * dt;
    }
  }
  w.monsters = w.monsters.filter((m) => !(m.state === "die" && m.stateTime > DIE_TIME));
}

// ── wall units ───────────────────────────────────────────────────────────────

function stepDefenders(w: World, dt: number) {
  const slotPos = new Map(w.layout.slots.map((s) => [s.id, s]));
  for (const d of w.defenders) {
    d.cooldown -= dt;
    d.attackTime += dt;
    const slot = slotPos.get(d.slotId);
    if (!slot || d.cooldown > 0) continue;
    const def = RANGED[d.kind];
    const range = def.range * w.layout.rangeMul;
    const target = frontMostTarget(w, slot.x, range, def.canHitFlying);
    if (!target) continue;
    d.cooldown = def.interval * w.layout.atkSpeedMul;
    d.attackTime = 0;
    const muzzleY = slot.y + 40;
    fire(w, {
      kind: d.kind === "archer" ? "arrow" : d.kind === "cannoneer" ? "cannonball" : "orb",
      fromX: slot.x + 18,
      fromY: muzzleY,
      target,
      speed: def.projectileSpeed,
      damage: def.damage * levelMul(d.level) * w.layout.dmgMul,
      splash: def.splash,
      canHitFlying: def.canHitFlying,
      slow: def.slow,
    });
    if (d.kind === "cannoneer") addEffect(w, "muzzle", slot.x + 30, muzzleY, 0.25, 0.7);
  }
}

// ── knights ──────────────────────────────────────────────────────────────────

function damageKnight(w: World, k: Knight, raw: number) {
  k.hp -= Math.max(1, Math.round(raw));
  k.hitFlash = 0.12;
  if (k.hp <= 0) {
    k.hp = 0;
    k.state = "dead";
    k.stateTime = 0;
    k.respawn = KNIGHT.respawn;
    addEffect(w, "dust", k.x, 0, 0.5, 1);
  }
}

function setKnightState(k: Knight, s: Knight["state"]) {
  if (k.state !== s) {
    k.state = s;
    k.stateTime = 0;
  }
}

function stepKnights(w: World, dt: number) {
  w.knights.forEach((k, index) => {
    k.stateTime += dt;
    k.hitFlash = Math.max(0, k.hitFlash - dt);
    k.attackTime += dt;
    k.cooldown -= dt;
    if (k.state === "dead") {
      k.respawn -= dt;
      if (k.respawn <= 0 && w.save.wall.facilities.gate > 0) {
        k.hp = k.maxHp;
        k.x = w.layout.frontX - 10;
        setKnightState(k, "walk");
      }
      return;
    }
    // Knights charge any ground monster on the field, however far out it is.
    let target: Monster | null = null;
    for (const m of w.monsters) {
      if (!isAlive(m) || m.flying) continue;
      if (!target || m.x < target.x) target = m;
    }
    if (target) {
      const gap = target.x - target.size * 0.3 - k.x;
      if (gap > KNIGHT.reach) {
        setKnightState(k, "walk");
        k.x += KNIGHT.speed * dt;
      } else {
        setKnightState(k, "attack");
        if (k.cooldown <= 0) {
          k.cooldown = KNIGHT.interval;
          k.attackTime = 0;
          const crit = rollCrit();
          damageMonster(w, target, KNIGHT.damage * levelMul(k.level) * w.layout.knightMul * critMul(crit), crit, 26);
          addEffect(w, "hit", k.x + 26, 34, 0.3, 0.6);
        }
      }
    } else {
      const home = knightHomeX(w, index);
      if (Math.abs(k.x - home) > 3) {
        setKnightState(k, "return");
        k.x += Math.sign(home - k.x) * KNIGHT.speed * dt;
      } else {
        setKnightState(k, "idle");
      }
    }
    k.x = Math.max(w.layout.frontX - 10, k.x);
  });
}

// ── fx ───────────────────────────────────────────────────────────────────────

function stepFx(w: World, dt: number) {
  for (const e of w.effects) e.t += dt;
  w.effects = w.effects.filter((e) => e.t < e.duration);
  for (const t of w.texts) {
    t.t += dt;
    t.y += dt * 40;
  }
  w.texts = w.texts.filter((t) => t.t < 0.9);
  w.shake = Math.max(0, w.shake - dt);
  w.wallHitFlash = Math.max(0, w.wallHitFlash - dt);
}

/** Exposed for the evolve animation. */
export function celebrate(w: World, text: string) {
  addText(w, w.layout.width / 2, w.layout.totalHeight + 10, text, "#ffe27a", true);
}
