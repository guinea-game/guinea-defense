import type { FacilityKind, WallTier } from "../types";

export const TIER_NAMES: Record<WallTier, string> = {
  0: "나무 성벽",
  1: "돌 성벽",
  2: "강화 성채",
  3: "황금 왕성",
};

export const LEVELS_PER_TIER = 5;
export const MAX_TIER: WallTier = 3;

/** Base HP per tier; each in-tier level adds TIER_LEVEL_HP_STEP of it. */
export const TIER_BASE_HP: Record<WallTier, number> = { 0: 300, 1: 900, 2: 2600, 3: 7000 };
export const TIER_LEVEL_HP_STEP = 0.3;
/** Flat damage reduction per hit. */
export const TIER_ARMOR: Record<WallTier, number> = { 0: 0, 1: 2, 2: 5, 3: 10 };
/** 층 확장 cap per tier. */
export const TIER_MAX_FLOORS: Record<WallTier, number> = { 0: 4, 1: 4, 2: 4, 3: 4 };

/** World-space geometry. */
export const WALL_WIDTH: Record<WallTier, number> = { 0: 128, 1: 138, 2: 148, 3: 158 };
export const PLINTH_H = 18;
export const FLOOR_H = 78;
export const BATTLEMENT_H = 20;
export const SLOTS_PER_FLOOR = 2;

/** Cost of the next 재질 강화 step (level or evolution). */
export function wallLevelCost(tier: WallTier, level: number): number {
  const steps = tier * LEVELS_PER_TIER + level;
  const evolving = level === LEVELS_PER_TIER - 1;
  return Math.round(40 * Math.pow(1.38, steps) * (evolving ? 2.5 : 1));
}

export function floorCost(currentFloors: number): number {
  return [0, 120, 600, 2400, 0][currentFloors] ?? 0;
}

export type FacilityDef = {
  name: string;
  desc: string;
  maxLevel: number;
  /** Minimum wall tier before it can be built. */
  unlockTier: WallTier;
  baseCost: number;
  costGrowth: number;
};

export const FACILITIES: Record<FacilityKind, FacilityDef> = {
  gate: {
    name: "성문",
    desc: "먼저 피해를 받아내고 기사기니가 출격합니다",
    maxLevel: 8,
    unlockTier: 0,
    baseCost: 60,
    costGrowth: 1.7,
  },
  tower: {
    name: "망루",
    desc: "모든 원거리 사거리 증가 + 꼭대기 배치 슬롯",
    maxLevel: 6,
    unlockTier: 0,
    baseCost: 90,
    costGrowth: 1.8,
  },
  turret: {
    name: "포탑",
    desc: "자동 발리스타가 공중·지상 적을 저격",
    maxLevel: 8,
    unlockTier: 1,
    baseCost: 260,
    costGrowth: 1.75,
  },
  cannon: {
    name: "대포",
    desc: "성벽 대포가 넓은 범위를 폭격",
    maxLevel: 8,
    unlockTier: 2,
    baseCost: 900,
    costGrowth: 1.8,
  },
};

export function facilityCost(kind: FacilityKind, level: number): number {
  const def = FACILITIES[kind];
  return Math.round(def.baseCost * Math.pow(def.costGrowth, level));
}

/** Gate HP pool, refilled between waves. */
export function gateMaxHp(level: number, tier: WallTier): number {
  if (level <= 0) return 0;
  return Math.round((80 + level * 70) * (1 + tier * 0.6));
}

export const TOWER_RANGE_BONUS_PER_LEVEL = 0.07;

export function turretStats(level: number) {
  return { damage: 18 * (1 + 0.45 * (level - 1)), interval: Math.max(0.55, 1.2 - level * 0.06), range: 520 };
}

export function cannonStats(level: number) {
  return { damage: 60 * (1 + 0.5 * (level - 1)), interval: Math.max(2.2, 4.2 - level * 0.2), splash: 90, range: 560 };
}

/** Max knights depends on the gate. */
export function maxKnights(gateLevel: number): number {
  if (gateLevel <= 0) return 0;
  return Math.min(4, 1 + Math.floor(gateLevel / 2));
}
