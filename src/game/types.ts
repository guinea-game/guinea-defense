// Pure game types — no React / React Native imports anywhere under src/game.
// World space: x grows to the right (wall at x=0 → monsters arrive from the right),
// y grows UPWARD from the ground line (y=0). The renderer flips y.
import type { WallLayout } from "./wall/wallModel";

export type WallTier = 0 | 1 | 2 | 3; // 나무 → 돌 → 강화 성채 → 황금 왕성
export type FacilityKind = "gate" | "tower";
export type SlotUnitKind = "archer" | "cannoneer" | "mage";
export type UnitKind = SlotUnitKind | "knight";
/** Banner buffs — exactly one active at a time, swappable for free once built. */
export type FlagKind = "attack" | "haste" | "gold" | "valor";

export type MonsterKind =
  | "slime"
  | "carrot"
  | "potato"
  | "mushroom"
  | "chick"
  | "beetle"
  | "bee"
  | "mouse"
  | "crow"
  | "cactus"
  | "snowRabbit"
  | "ninjaFrog"
  | "pig"
  | "magpie"
  | "salamander"
  | "cauldron"
  | "shrineFox"
  | "bossPotato"
  | "bossCarrot"
  | "bossMushroom"
  | "bossSlime"
  | "bossChick"
  | "bossFatCat"
  | "bossKingCrab"
  | "bossPanda"
  | "bossIceGolem"
  | "bossPumpkin"
  | "bossQueenBee"
  | "bossDragon";

/** Persistent wall growth. */
export type WallProgress = {
  tier: WallTier;
  /** 1..4 (층 확장), capped by tier. */
  floors: number;
  /** 방어시설 levels, 0 = not built. */
  facilities: Record<FacilityKind, number>;
  /** Banner: one-time unlock, then free to swap between the 4 buffs. */
  banner: { built: boolean; kind: FlagKind };
};

export type SlotAssignment = { kind: SlotUnitKind; level: number };

/** Battle-drop ingredients (tied to a monster kind) + farm-grown ingredients, one shared inventory. */
export type IngredientKind = "carrot" | "potato" | "mushroom" | "egg" | "honey" | "wheat" | "tomato" | "berry";

export type ResearchKind = "sharpWeapons" | "quickHands" | "tradeSense" | "fertileSoil" | "expeditionGear";

export type DishKind = "veggieSoup" | "grilledMushroom" | "omelette" | "honeyBread" | "berryTart";

export type ExpeditionTargetKind = "forest" | "desert" | "cave" | "coast";

/** Cosmetic guinea variants discoverable via expeditions (art already exists, unused until found).
 *  Deliberately excludes the lab/restaurant mascots (witch, chef) — those are always visible,
 *  not something you "discover". */
export type GuineaVariantKind = "cowboy" | "detective" | "explorer" | "samurai" | "boxer" | "nurse";

export type CropKind = "wheat" | "tomato" | "berry";

export type ExpeditionRun = { target: ExpeditionTargetKind; startedAt: number };

export type FarmPlot = { crop: CropKind | null; plantedAt: number | null };

/** Everything that survives an app restart. */
export type SaveData = {
  version: 1;
  gold: number;
  /** Wave the next run starts from (after the last cleared boss). */
  checkpointWave: number;
  bestWave: number;
  wall: WallProgress;
  /** slotId → unit placed there. */
  slots: Record<string, SlotAssignment>;
  knights: { count: number; level: number };
  /** Guinea City: shared ingredient inventory (battle drops + farm harvest). */
  ingredients: Record<IngredientKind, number>;
  /** Witch Lab: level per research node, 0 = not researched. */
  research: Record<ResearchKind, number>;
  /** Expedition guild: the one active run (if any) + cosmetic guineas found so far. */
  expedition: { active: ExpeditionRun | null; discovered: GuineaVariantKind[] };
  /** Farm: fixed set of plots. */
  farm: { plots: FarmPlot[] };
  /** Underground mine: floors dug and miner guineas hired. */
  mine: { depth: number; miners: number };
};

export type MonsterState = "walk" | "attack" | "die";

export type Monster = {
  id: number;
  kind: MonsterKind;
  x: number;
  /** Feet height — 0 for walkers, >0 for flyers. */
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  armor: number;
  attackInterval: number;
  attackTimer: number;
  reward: number;
  size: number;
  flying: boolean;
  boss: boolean;
  state: MonsterState;
  /** Seconds spent in the current state (drives animation frames). */
  stateTime: number;
  /** Counts down from HIT_FLASH after taking damage. */
  hitFlash: number;
  /** Seconds left of the current hit-reaction pose. */
  hitPose: number;
  knockback: number;
  slowTime: number;
  slowFactor: number;
  /** Attack lunge 0..1 for the render. */
  lunge: number;
  /** Phase offset so a crowd doesn't bob in lock-step. */
  phase: number;
};

export type Defender = {
  slotId: string;
  kind: SlotUnitKind;
  level: number;
  cooldown: number;
  /** Seconds since the last shot (attack animation clock). */
  attackTime: number;
};

export type KnightState = "walk" | "attack" | "return" | "dead" | "idle";

export type Knight = {
  id: number;
  x: number;
  hp: number;
  maxHp: number;
  level: number;
  state: KnightState;
  stateTime: number;
  cooldown: number;
  respawn: number;
  hitFlash: number;
  attackTime: number;
};

export type ProjectileKind = "arrow" | "cannonball" | "orb";

export type Projectile = {
  id: number;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  damage: number;
  /** Splash radius; 0 = single target. */
  splash: number;
  /** Homing target (orbs). */
  targetId?: number;
  slow?: { factor: number; time: number };
  canHitFlying: boolean;
  life: number;
  crit: boolean;
};

export type EffectKind = "explosion" | "hit" | "magicHit" | "coin" | "dust" | "evolve" | "bossBurst" | "muzzle";

export type Effect = {
  id: number;
  kind: EffectKind;
  x: number;
  y: number;
  t: number;
  duration: number;
  scale: number;
};

export type FloatText = {
  id: number;
  x: number;
  y: number;
  t: number;
  text: string;
  color: string;
  big: boolean;
};

export type WavePhase = "prep" | "fighting" | "cleared" | "defeated";

export type SpawnEntry = { kind: MonsterKind; at: number };

/** Discrete things the UI / sound layer may react to. Drained once per frame. */
export type GameEvent =
  | { type: "waveStart"; wave: number; boss: boolean }
  | { type: "waveCleared"; wave: number; reward: number }
  | { type: "bossAppear"; kind: MonsterKind }
  | { type: "bossDefeated" }
  | { type: "defeated"; wave: number; checkpoint: number }
  | { type: "shoot"; kind: ProjectileKind }
  | { type: "hit"; crit: boolean }
  | { type: "explode" }
  | { type: "wallHit" }
  | { type: "kill"; gold: number }
  | { type: "drop"; kind: IngredientKind; qty: number };

export type World = {
  time: number;
  wave: number;
  phase: WavePhase;
  phaseTime: number;
  spawnQueue: SpawnEntry[];
  waveTime: number;
  monsters: Monster[];
  defenders: Defender[];
  knights: Knight[];
  projectiles: Projectile[];
  effects: Effect[];
  texts: FloatText[];
  wallHp: number;
  gateHp: number;
  wallHitFlash: number;
  shake: number;
  nextId: number;
  events: GameEvent[];
  save: SaveData;
  /** Derived from save.wall — recomputed whenever an upgrade lands. */
  layout: WallLayout;
  /** Set when `save` changed and should be persisted. */
  dirty: boolean;
  /** Game speed multiplier (1x / 2x). */
  speed: number;
  paused: boolean;
  /** Dev tool: purchases cost nothing (never persisted). */
  devInfiniteGold: boolean;
};
