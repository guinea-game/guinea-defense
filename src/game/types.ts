// Pure game types — no React / React Native imports anywhere under src/game.
// World space: x grows to the right (wall at x=0 → monsters arrive from the right),
// y grows UPWARD from the ground line (y=0). The renderer flips y.
import type { WallLayout } from "./wall/wallModel";

export type WallTier = 0 | 1 | 2 | 3; // 나무 → 돌 → 강화 성채 → 황금 왕성
export type FacilityKind = "gate" | "tower" | "turret" | "cannon";
export type SlotUnitKind = "archer" | "cannoneer" | "mage";
export type UnitKind = SlotUnitKind | "knight";

export type MonsterKind =
  | "slime"
  | "carrot"
  | "potato"
  | "mushroom"
  | "chick"
  | "beetle"
  | "bee"
  | "bossPotato"
  | "bossCarrot"
  | "bossMushroom"
  | "bossSlime"
  | "bossChick";

/** Persistent wall growth — three independent upgrade tracks. */
export type WallProgress = {
  tier: WallTier;
  /** 0..LEVELS_PER_TIER-1 inside the current tier (재질 강화). */
  level: number;
  /** 1..4 (층 확장), capped by tier. */
  floors: number;
  /** 방어시설 levels, 0 = not built. */
  facilities: Record<FacilityKind, number>;
};

export type SlotAssignment = { kind: SlotUnitKind; level: number };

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

export type ProjectileKind = "arrow" | "cannonball" | "orb" | "bolt" | "bigShell";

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
  | { type: "evolve"; tier: WallTier };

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
  turretCooldown: number;
  cannonCooldown: number;
  turretAttackTime: number;
  cannonAttackTime: number;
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
