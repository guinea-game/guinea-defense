import type { MonsterKind, SpawnEntry } from "../types";
import { BOSS_ROTATION, MONSTERS } from "./monsters";

export const BOSS_EVERY = 5;
export const PREP_TIME = 4;
export const CLEARED_TIME = 2.2;
export const DEFEATED_TIME = 3;

export function isBossWave(wave: number): boolean {
  return wave % BOSS_EVERY === 0;
}

/** Stat multiplier applied to every monster spawned in `wave`. */
export function waveHpMul(wave: number): number {
  return Math.pow(1.13, wave - 1);
}

export function waveDamageMul(wave: number): number {
  return Math.pow(1.07, wave - 1);
}

export function waveReward(wave: number): number {
  return Math.round(20 + wave * 8 + (isBossWave(wave) ? wave * 10 : 0));
}

/** Checkpoint = the wave right after the most recently cleared boss wave. */
export function checkpointFor(wave: number): number {
  return Math.floor((wave - 1) / BOSS_EVERY) * BOSS_EVERY + 1;
}

// Deterministic per-wave RNG so a wave plays the same way on retry.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildWave(wave: number): SpawnEntry[] {
  const rand = mulberry32(wave * 7919);
  const pool = (Object.keys(MONSTERS) as MonsterKind[]).filter((k) => {
    const def = MONSTERS[k];
    return !def.boss && def.fromWave <= wave;
  });
  const totalWeight = pool.reduce((sum, k) => sum + MONSTERS[k].weight, 0);
  const pick = (): MonsterKind => {
    let r = rand() * totalWeight;
    for (const k of pool) {
      r -= MONSTERS[k].weight;
      if (r <= 0) return k;
    }
    return pool[pool.length - 1];
  };

  const count = Math.min(42, 6 + Math.round(wave * 1.8));
  const interval = Math.max(0.45, 1.35 - wave * 0.035);
  const entries: SpawnEntry[] = [];
  let t = 0.5;
  for (let i = 0; i < count; i++) {
    entries.push({ kind: pick(), at: t });
    // Small clumps: every few spawns comes a quick burst.
    t += i % 5 === 4 ? interval * 2.2 : interval * (0.6 + rand() * 0.8);
  }
  if (isBossWave(wave)) {
    const boss = BOSS_ROTATION[(wave / BOSS_EVERY - 1) % BOSS_ROTATION.length];
    entries.push({ kind: boss, at: Math.max(4, t * 0.45) });
  }
  return entries.sort((a, b) => a.at - b.at);
}
