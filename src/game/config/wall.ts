import type { FacilityKind, FlagKind, WallTier } from "../types";

/** Base HP per tier. */
export const TIER_BASE_HP: Record<WallTier, number> = { 0: 300, 1: 900, 2: 2600, 3: 7000 };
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

export function floorCost(currentFloors: number): number {
  return [0, 120, 600, 2400, 0][currentFloors] ?? 0;
}

export type FacilityDef = {
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
};

export const FACILITIES: Record<FacilityKind, FacilityDef> = {
  gate: {
    name: "성문",
    desc: "먼저 피해를 받아내고 기사기니가 출격합니다",
    maxLevel: 8,
    baseCost: 60,
    costGrowth: 1.7,
  },
  tower: {
    name: "망루",
    desc: "모든 원거리 사거리 증가 + 꼭대기 배치 슬롯",
    maxLevel: 6,
    baseCost: 90,
    costGrowth: 1.8,
  },
};

export function facilityCost(kind: FacilityKind, level: number): number {
  const def = FACILITIES[kind];
  return Math.round(def.baseCost * Math.pow(def.costGrowth, level));
}

/** Gate HP pool, refilled between waves. */
export function gateMaxHp(level: number): number {
  if (level <= 0) return 0;
  return Math.round(80 + level * 70);
}

export const TOWER_RANGE_BONUS_PER_LEVEL = 0.07;

/** Max knights depends on the gate. */
export function maxKnights(gateLevel: number): number {
  if (gateLevel <= 0) return 0;
  return Math.min(4, 1 + Math.floor(gateLevel / 2));
}

// ── banner (깃발): one-time unlock, then a free pick of 4 buffs ────────────────

export const BANNER_COST = 150;

export type FlagDef = {
  name: string;
  desc: string;
  /** Vector colors for the pennant cloth and its icon. */
  cloth: string;
  icon: string;
  /** Exactly one of these differs from 1 per flag. */
  dmgMul: number;
  atkSpeedMul: number;
  goldMul: number;
  knightMul: number;
};

export const FLAGS: Record<FlagKind, FlagDef> = {
  attack: {
    name: "공격기",
    desc: "원거리 유닛 공격력 +15%",
    cloth: "#c0392b",
    icon: "#ffe27a",
    dmgMul: 1.15,
    atkSpeedMul: 1,
    goldMul: 1,
    knightMul: 1,
  },
  haste: {
    name: "신속기",
    desc: "원거리 유닛 공격속도 +15%",
    cloth: "#2980b9",
    icon: "#eafcff",
    dmgMul: 1,
    atkSpeedMul: 1 / 1.15,
    goldMul: 1,
    knightMul: 1,
  },
  gold: {
    name: "재물기",
    desc: "골드 획득 +20%",
    cloth: "#f1c40f",
    icon: "#6b4a10",
    dmgMul: 1,
    atkSpeedMul: 1,
    goldMul: 1.2,
    knightMul: 1,
  },
  valor: {
    name: "용맹기",
    desc: "기사기니 공격력·체력 +25%",
    cloth: "#8e44ad",
    icon: "#f3e6ff",
    dmgMul: 1,
    atkSpeedMul: 1,
    goldMul: 1,
    knightMul: 1.25,
  },
};
