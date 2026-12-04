// The mine: floors are dug one at a time, top down; hired miners earn gold with every swing.
import { MINERS, MINE_FLOORS, MINE_YIELD } from "../config/mine";
import { spend } from "./economy";
import type { SaveData, World } from "../types";

export function digMine(w: World): boolean {
  const floor = MINE_FLOORS[w.save.mine.depth];
  if (!floor || !spend(w, floor.cost)) return false;
  w.save.mine = { ...w.save.mine, depth: w.save.mine.depth + 1 };
  w.dirty = true;
  return true;
}

export const minerCount = (save: SaveData) => save.mine.miners ?? 0;
export const minerCapacity = (save: SaveData) => save.mine.depth * MINERS.perFloor;
export const minerCost = (save: SaveData) => Math.round(MINERS.baseCost * Math.pow(MINERS.costGrowth, minerCount(save)));

export function hireMiner(w: World): boolean {
  if (minerCount(w.save) >= minerCapacity(w.save) || !spend(w, minerCost(w.save))) return false;
  w.save.mine = { ...w.save.mine, miners: minerCount(w.save) + 1 };
  w.dirty = true;
  return true;
}

export type Miner = { floor: number; slot: number; yield: number; /** 0..1 through the current swing; the pick lands at 0. */ swing: number };

/** Where each hired miner works and how far along their swing they are at `time`. */
export function miners(save: SaveData, time: number): Miner[] {
  return Array.from({ length: Math.min(minerCount(save), minerCapacity(save)) }, (_, i) => {
    const floor = save.mine.depth - 1 - Math.floor(i / MINERS.perFloor);
    const swing = (time / MINERS.swingSec + i * 0.37) % 1; // staggered so they don't strike in unison
    return { floor, slot: i % MINERS.perFloor, yield: MINE_YIELD[floor], swing };
  });
}

export function goldPerSecond(save: SaveData) {
  return miners(save, 0).reduce((sum, m) => sum + m.yield, 0) / MINERS.swingSec;
}

export function stepMine(w: World, dt: number) {
  for (const m of miners(w.save, w.time)) {
    // the swing wrapped around during this step: the pick landed
    if (m.swing < dt / MINERS.swingSec) {
      w.save.gold += m.yield;
      w.dirty = true;
    }
  }
}
