// Witch Lab: a flat list of research nodes (no tree/prereqs for v1), same cost-growth
// shape as FACILITIES in wall.ts. Three fold into combat stats (read by wallModel's
// stats()); the other two are read directly by the farm/expedition engines.
import type { ResearchKind } from "../types";

export type ResearchDef = {
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
  /** Bonus applied per level — a 1+level*perLevel multiplier wherever this node is read. */
  perLevel: number;
};

export const RESEARCH: Record<ResearchKind, ResearchDef> = {
  sharpWeapons: { name: "무기 강화", desc: "원거리 유닛 공격력 +4%/레벨", maxLevel: 10, baseCost: 80, costGrowth: 1.35, perLevel: 0.04 },
  quickHands: { name: "민첩한 손놀림", desc: "원거리 유닛 공격속도 +3%/레벨", maxLevel: 10, baseCost: 80, costGrowth: 1.35, perLevel: 0.03 },
  tradeSense: { name: "상업 감각", desc: "처치 골드 +3%/레벨", maxLevel: 10, baseCost: 100, costGrowth: 1.4, perLevel: 0.03 },
  fertileSoil: { name: "비옥한 토양", desc: "농장 작물 성장 속도 +5%/레벨", maxLevel: 8, baseCost: 70, costGrowth: 1.3, perLevel: 0.05 },
  expeditionGear: { name: "원정 장비", desc: "원정대 보상 +5%/레벨", maxLevel: 8, baseCost: 90, costGrowth: 1.3, perLevel: 0.05 },
};

export function researchCost(research: Record<ResearchKind, number>, kind: ResearchKind): number | null {
  const level = research[kind];
  const def = RESEARCH[kind];
  if (level >= def.maxLevel) return null;
  return Math.round(def.baseCost * Math.pow(def.costGrowth, level));
}

/** 1 + level*perLevel — used both by wallModel (combat nodes) and the farm/expedition engines. */
export function researchMul(research: Record<ResearchKind, number>, kind: ResearchKind): number {
  return 1 + research[kind] * RESEARCH[kind].perLevel;
}
