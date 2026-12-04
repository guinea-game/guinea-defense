import { KNIGHT, levelMul } from "../config/units";
import { FARM_PLOT_COUNT } from "../config/farm";
import { computeWallLayout } from "../wall/wallModel";
import type { Defender, IngredientKind, Knight, ResearchKind, SaveData, World } from "../types";

const EMPTY_INGREDIENTS: Record<IngredientKind, number> = {
  carrot: 0,
  potato: 0,
  mushroom: 0,
  egg: 0,
  honey: 0,
  wheat: 0,
  tomato: 0,
  berry: 0,
};

const EMPTY_RESEARCH: Record<ResearchKind, number> = {
  sharpWeapons: 0,
  quickHands: 0,
  tradeSense: 0,
  fertileSoil: 0,
  expeditionGear: 0,
};

export const SPAWN_DISTANCE = 600; // world units beyond the wall front where monsters appear
/** Monsters further than this beyond the wall front are not yet targetable (kept in step with the camera's MIN_BATTLE_VIEW so nothing is shot off-screen). */
export const TARGETABLE_DISTANCE = 540;

export function defaultSave(): SaveData {
  return {
    version: 1,
    gold: 80,
    checkpointWave: 1,
    bestWave: 0,
    wall: { tier: 0, floors: 1, facilities: { gate: 0, tower: 0 }, banner: { built: false, kind: "attack" } },
    // Start with one archer so the first wave is playable without any input.
    slots: { "f0-1": { kind: "archer", level: 1 } },
    knights: { count: 0, level: 1 },
    ingredients: { ...EMPTY_INGREDIENTS },
    research: { ...EMPTY_RESEARCH },
    expedition: { active: null, discovered: [] },
    farm: { plots: Array.from({ length: FARM_PLOT_COUNT }, () => ({ crop: null, plantedAt: null })) },
    mine: { depth: 0, miners: 0 },
  };
}

export function createWorld(save: SaveData): World {
  const layout = computeWallLayout(save.wall, save.research);
  const w: World = {
    time: 0,
    wave: save.checkpointWave,
    phase: "prep",
    phaseTime: 0,
    spawnQueue: [],
    waveTime: 0,
    monsters: [],
    defenders: [],
    knights: [],
    projectiles: [],
    effects: [],
    texts: [],
    wallHp: layout.maxHp,
    gateHp: layout.gateMaxHp,
    wallHitFlash: 0,
    shake: 0,
    nextId: 1,
    events: [],
    save,
    layout,
    dirty: false,
    speed: 1,
    paused: false,
    devInfiniteGold: false,
  };
  syncUnits(w);
  return w;
}

/** Rebuild layout + defender/knight lists after the save changed. Keeps cooldowns. */
export function syncUnits(w: World) {
  const prevMax = w.layout.maxHp;
  const prevGate = w.layout.gateMaxHp;
  w.layout = computeWallLayout(w.save.wall, w.save.research);
  // Upgrades raise current HP by the same amount as max HP (an upgrade never feels like damage).
  w.wallHp = Math.min(w.layout.maxHp, w.wallHp + Math.max(0, w.layout.maxHp - prevMax));
  w.gateHp = Math.min(w.layout.gateMaxHp, w.gateHp + Math.max(0, w.layout.gateMaxHp - prevGate));

  const validSlots = new Set(w.layout.slots.map((s) => s.id));
  const old = new Map(w.defenders.map((d) => [d.slotId, d]));
  const defenders: Defender[] = [];
  for (const [slotId, a] of Object.entries(w.save.slots)) {
    if (!validSlots.has(slotId)) continue;
    const prev = old.get(slotId);
    defenders.push({
      slotId,
      kind: a.kind,
      level: a.level,
      cooldown: prev && prev.kind === a.kind ? prev.cooldown : 0.4,
      attackTime: prev?.attackTime ?? 9,
    });
  }
  w.defenders = defenders;

  const want = w.save.knights.count;
  const maxHp = Math.round(KNIGHT.hp * levelMul(w.save.knights.level) * w.layout.knightMul);
  const knights: Knight[] = w.knights.slice(0, want).map((k) => ({
    ...k,
    level: w.save.knights.level,
    hp: k.state === "dead" ? k.hp : Math.min(maxHp, k.hp + (maxHp - k.maxHp)),
    maxHp,
  }));
  while (knights.length < want) {
    knights.push({
      id: w.nextId++,
      x: w.layout.frontX - 10,
      hp: maxHp,
      maxHp,
      level: w.save.knights.level,
      state: "walk",
      stateTime: 0,
      cooldown: 0,
      respawn: 0,
      hitFlash: 0,
      attackTime: 9,
    });
  }
  w.knights = knights;
}

export function knightHomeX(w: World, index: number): number {
  return w.layout.frontX + 26 + index * 26;
}

export function toggleSpeed(w: World) {
  w.speed = w.speed === 1 ? 2 : 1;
}

/** Dev tool: add gold outright. */
export function grantGold(w: World, amount: number) {
  w.save.gold += amount;
  w.dirty = true;
}

/** Dev tool: free purchases while on. */
export function toggleInfiniteGold(w: World) {
  w.devInfiniteGold = !w.devInfiniteGold;
}

/** Gold the UI should treat as available (Infinity in infinite-gold mode). */
export function spendableGold(w: World): number {
  return w.devInfiniteGold ? Infinity : w.save.gold;
}

export function togglePause(w: World) {
  w.paused = !w.paused;
}
