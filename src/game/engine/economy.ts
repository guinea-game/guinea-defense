// Every gold-spending action. Each returns true on success and leaves the world in a
// consistent state (layout + unit lists resynced). UI calls these; nothing else mutates save.
import { KNIGHT, MAX_UNIT_LEVEL, RANGED, unitLevelCost } from "../config/units";
import { FACILITIES, LEVELS_PER_TIER, TIER_NAMES, facilityCost, floorCost, maxKnights, wallLevelCost } from "../config/wall";
import { canLevelWall, maxFloors, nextWallLevel } from "../wall/wallModel";
import { addEffect, addText } from "./combat";
import { syncUnits } from "./world";
import type { FacilityKind, SaveData, SlotUnitKind, World } from "../types";

function spend(w: World, cost: number): boolean {
  if (cost <= 0) return false;
  if (w.devInfiniteGold) return true;
  if (w.save.gold < cost) return false;
  w.save.gold -= cost;
  w.dirty = true;
  return true;
}

// ── costs (pure, for the UI) ─────────────────────────────────────────────────

export function ownedCount(save: SaveData, kind: SlotUnitKind): number {
  return Object.values(save.slots).filter((s) => s.kind === kind).length;
}

export function summonCost(save: SaveData, kind: SlotUnitKind): number {
  return Math.round(RANGED[kind].summonCost * (1 + 0.6 * ownedCount(save, kind)));
}

export function slotUpgradeCost(save: SaveData, slotId: string): number | null {
  const a = save.slots[slotId];
  if (!a || a.level >= MAX_UNIT_LEVEL) return null;
  return unitLevelCost(RANGED[a.kind].summonCost, a.level);
}

export function knightCost(save: SaveData): number | null {
  if (save.knights.count >= maxKnights(save.wall.facilities.gate)) return null;
  return Math.round(KNIGHT.summonCost * Math.pow(2, save.knights.count));
}

export function knightUpgradeCost(save: SaveData): number | null {
  if (save.knights.level >= MAX_UNIT_LEVEL || save.knights.count === 0) return null;
  return unitLevelCost(KNIGHT.summonCost, save.knights.level) * Math.max(1, save.knights.count);
}

export function wallUpgradeCost(save: SaveData): number | null {
  return canLevelWall(save.wall) ? wallLevelCost(save.wall.tier, save.wall.level) : null;
}

export function willEvolve(save: SaveData): boolean {
  return save.wall.level === LEVELS_PER_TIER - 1 && canLevelWall(save.wall);
}

export function addFloorCost(save: SaveData): number | null {
  return save.wall.floors < maxFloors(save.wall) ? floorCost(save.wall.floors) : null;
}

export function facilityUpgradeCost(save: SaveData, kind: FacilityKind): number | null {
  const lv = save.wall.facilities[kind];
  const def = FACILITIES[kind];
  if (lv >= def.maxLevel || save.wall.tier < def.unlockTier) return null;
  return facilityCost(kind, lv);
}

// ── actions ──────────────────────────────────────────────────────────────────

export function summonToSlot(w: World, slotId: string, kind: SlotUnitKind): boolean {
  if (w.save.slots[slotId] || !w.layout.slots.some((s) => s.id === slotId)) return false;
  if (!spend(w, summonCost(w.save, kind))) return false;
  w.save.slots[slotId] = { kind, level: 1 };
  syncUnits(w);
  const slot = w.layout.slots.find((s) => s.id === slotId)!;
  addEffect(w, "evolve", slot.x, slot.y + 30, 0.6, 0.5);
  return true;
}

export function upgradeSlot(w: World, slotId: string): boolean {
  const cost = slotUpgradeCost(w.save, slotId);
  if (cost === null || !spend(w, cost)) return false;
  w.save.slots[slotId] = { ...w.save.slots[slotId], level: w.save.slots[slotId].level + 1 };
  syncUnits(w);
  return true;
}

/** Swap (or move) the units in two slots — free. */
export function swapSlots(w: World, a: string, b: string): boolean {
  if (a === b) return false;
  const sa = w.save.slots[a];
  const sb = w.save.slots[b];
  if (!sa && !sb) return false;
  if (sb) w.save.slots[a] = sb;
  else delete w.save.slots[a];
  if (sa) w.save.slots[b] = sa;
  else delete w.save.slots[b];
  w.dirty = true;
  syncUnits(w);
  return true;
}

export function buyKnight(w: World): boolean {
  const cost = knightCost(w.save);
  if (cost === null || !spend(w, cost)) return false;
  w.save.knights = { ...w.save.knights, count: w.save.knights.count + 1 };
  syncUnits(w);
  return true;
}

export function upgradeKnights(w: World): boolean {
  const cost = knightUpgradeCost(w.save);
  if (cost === null || !spend(w, cost)) return false;
  w.save.knights = { ...w.save.knights, level: w.save.knights.level + 1 };
  syncUnits(w);
  return true;
}

export function upgradeWall(w: World): boolean {
  const cost = wallUpgradeCost(w.save);
  if (cost === null || !spend(w, cost)) return false;
  const { next, evolved } = nextWallLevel(w.save.wall);
  w.save.wall = next;
  syncUnits(w);
  if (evolved) {
    w.wallHp = w.layout.maxHp; // a new wall material arrives fully built
    addEffect(w, "evolve", w.layout.width / 2, w.layout.bodyTop / 2, 1.1, 2.2);
    addText(w, w.layout.width / 2, w.layout.totalHeight + 10, `${TIER_NAMES[next.tier]}!`, "#ffe27a", true);
    w.shake = Math.max(w.shake, 0.25);
    w.events.push({ type: "evolve", tier: next.tier });
  }
  return true;
}

export function addFloor(w: World): boolean {
  const cost = addFloorCost(w.save);
  if (cost === null || !spend(w, cost)) return false;
  w.save.wall = { ...w.save.wall, floors: w.save.wall.floors + 1 };
  syncUnits(w);
  addEffect(w, "evolve", w.layout.width / 2, w.layout.bodyTop - 30, 0.8, 1.4);
  return true;
}

export function upgradeFacility(w: World, kind: FacilityKind): boolean {
  const cost = facilityUpgradeCost(w.save, kind);
  if (cost === null || !spend(w, cost)) return false;
  w.save.wall = { ...w.save.wall, facilities: { ...w.save.wall.facilities, [kind]: w.save.wall.facilities[kind] + 1 } };
  syncUnits(w);
  return true;
}
