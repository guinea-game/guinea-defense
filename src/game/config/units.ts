import type { SlotUnitKind, UnitKind } from "../types";

export type RangedDef = {
  name: string;
  desc: string;
  damage: number;
  interval: number;
  range: number;
  projectileSpeed: number;
  splash: number;
  canHitFlying: boolean;
  slow?: { factor: number; time: number };
  summonCost: number;
};

export const RANGED: Record<SlotUnitKind, RangedDef> = {
  archer: {
    name: "궁수기니",
    desc: "빠른 화살, 공중 공격 가능",
    damage: 11,
    interval: 0.85,
    range: 420,
    projectileSpeed: 560,
    splash: 0,
    canHitFlying: true,
    summonCost: 30,
  },
  cannoneer: {
    name: "포수기니",
    desc: "느리지만 강력한 범위 포탄",
    damage: 28,
    interval: 2.3,
    range: 380,
    projectileSpeed: 420,
    splash: 60,
    canHitFlying: false,
    summonCost: 70,
  },
  mage: {
    name: "마법사기니",
    desc: "유도 마법구, 적을 느리게",
    damage: 15,
    interval: 1.4,
    range: 400,
    projectileSpeed: 340,
    splash: 0,
    canHitFlying: true,
    slow: { factor: 0.55, time: 1.6 },
    summonCost: 60,
  },
};

export const KNIGHT = {
  name: "기사기니",
  desc: "성문에서 출격하는 근접 탱커",
  hp: 130,
  damage: 14,
  interval: 0.8,
  speed: 80,
  reach: 34,
  leash: 320,
  respawn: 7,
  summonCost: 50,
};

export const UNIT_NAMES: Record<UnitKind, string> = {
  archer: RANGED.archer.name,
  cannoneer: RANGED.cannoneer.name,
  mage: RANGED.mage.name,
  knight: KNIGHT.name,
};

export const MAX_UNIT_LEVEL = 15;

export function levelMul(level: number): number {
  return 1 + 0.32 * (level - 1);
}

export function unitLevelCost(baseCost: number, level: number): number {
  return Math.round(baseCost * 1.2 * Math.pow(1.55, level - 1));
}

export const CRIT_CHANCE = 0.12;
export const CRIT_MUL = 2;
