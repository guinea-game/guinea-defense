// Witch Lab actions. Named lab.ts (not research.ts) to avoid colliding with
// src/game/config/research.ts, which holds the node definitions this reads.
import { RESEARCH, researchCost } from "../config/research";
import { spend } from "./economy";
import { syncUnits } from "./world";
import type { ResearchKind, World } from "../types";

export { researchCost };

export function doResearch(w: World, kind: ResearchKind): boolean {
  const cost = researchCost(w.save.research, kind);
  if (cost === null || !spend(w, cost)) return false;
  w.save.research[kind] += 1;
  syncUnits(w); // re-derives wallModel stats, which fold research bonuses into dmgMul/atkSpeedMul/goldMul
  return true;
}

export function researchLevel(w: World, kind: ResearchKind): number {
  return w.save.research[kind];
}

export function researchMaxed(w: World, kind: ResearchKind): boolean {
  return w.save.research[kind] >= RESEARCH[kind].maxLevel;
}
