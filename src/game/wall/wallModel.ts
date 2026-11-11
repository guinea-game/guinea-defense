// Turns WallProgress (the three independent upgrade tracks) into concrete geometry +
// stats. The renderer only composes parts at the positions computed here, so wall art
// can be swapped per part without touching the game logic.
import {
  BATTLEMENT_H,
  FLOOR_H,
  LEVELS_PER_TIER,
  MAX_TIER,
  PLINTH_H,
  SLOTS_PER_FLOOR,
  TIER_ARMOR,
  TIER_BASE_HP,
  TIER_LEVEL_HP_STEP,
  TIER_MAX_FLOORS,
  TOWER_RANGE_BONUS_PER_LEVEL,
  WALL_WIDTH,
  gateMaxHp,
} from "../config/wall";
import { STAGED_WALLS, STAGE_SCALE, type PxBand, type StageSet } from "../config/wallStages";
import type { WallProgress, WallTier } from "../types";

export type WallSlot = {
  id: string;
  /** Floor index (0 = ground floor); -1 for the watchtower slot. */
  floor: number;
  x: number;
  /** Feet height of a unit standing in this slot. */
  y: number;
};

export type Rect = { x: number; y: number; w: number; h: number }; // y = bottom edge (world y-up)

/** Whole-fort stage image for the current floor count, placed in world units. */
export type StageArt = {
  /** 0-based stage index (= floors - 1). */
  index: number;
  w: number;
  h: number;
  /** Bands (world rects) re-drawn over defenders: one per floor, then the hut's. */
  covers: { floor: number; rect: Rect; src: PxBand }[];
};

export type WallLayout = {
  tier: WallTier;
  /** Present when this tier swaps whole-fort images per floor count. */
  stage: StageArt | null;
  width: number;
  /** Top of the wall body (walkway height). */
  bodyTop: number;
  /** Highest point including facilities on top — used by the camera. */
  totalHeight: number;
  plinth: Rect;
  floors: Rect[];
  battlement: Rect;
  slots: WallSlot[];
  gate: Rect | null;
  tower: Rect | null;
  turret: { x: number; y: number } | null;
  cannon: { x: number; y: number } | null;
  /** x where monsters stop and attack. */
  frontX: number;
  maxHp: number;
  armor: number;
  gateMaxHp: number;
  rangeMul: number;
};

export function slotId(floor: number, index: number): string {
  return floor < 0 ? "tower" : `f${floor}-${index}`;
}

function stats(p: WallProgress) {
  return {
    maxHp: Math.round(TIER_BASE_HP[p.tier] * (1 + TIER_LEVEL_HP_STEP * p.level) * (1 + 0.15 * (p.floors - 1))),
    armor: TIER_ARMOR[p.tier],
    gateMaxHp: gateMaxHp(p.facilities.gate, p.tier),
    rangeMul: 1 + p.facilities.tower * TOWER_RANGE_BONUS_PER_LEVEL,
  };
}

function band(b: PxBand, k: number): Rect {
  return { x: b[0] * k, y: b[2] * k, w: (b[1] - b[0]) * k, h: (b[3] - b[2]) * k };
}

/** Staged wall: one image per floor count, slots/covers read from its spec. */
function computeStageLayout(p: WallProgress, set: StageSet): WallLayout {
  const k = STAGE_SCALE;
  const index = Math.min(p.floors, set.stages.length) - 1;
  const st = set.stages[index];
  const slots: WallSlot[] = [];
  const covers: StageArt["covers"] = [];
  st.floors.forEach((f, i) => {
    f.slots.forEach((sx, j) => slots.push({ id: slotId(i, j), floor: i, x: sx * k, y: f.feet * k }));
    covers.push({ floor: i, rect: band(f.cover, k), src: f.cover });
  });
  const { tower: towerLv, turret: turretLv, cannon: cannonLv, gate: gateLv } = p.facilities;
  if (towerLv > 0) {
    slots.push({ id: slotId(-1, 0), floor: -1, x: st.hut.x * k, y: st.hut.feet * k });
    if (st.hut.cover) covers.push({ floor: -1, rect: band(st.hut.cover, k), src: st.hut.cover });
  }
  const top = st.floors[st.floors.length - 1];
  const width = st.w * k;
  const front = set.front * k;
  const bodyTop = top.feet * k;
  const gate: Rect | null = gateLv > 0 ? { x: set.gateLeft * k, y: 0, w: front - set.gateLeft * k, h: st.floors[0].feet * k } : null;
  // Facilities sit at the right end of the top floor's railing.
  const turret = turretLv > 0 ? { x: top.cover[1] * k - 30, y: bodyTop } : null;
  const cannon = cannonLv > 0 ? { x: front - 26, y: st.floors[Math.min(1, st.floors.length - 1)].feet * k - 4 } : null;
  return {
    tier: p.tier,
    stage: { index, w: st.w * k, h: st.h * k, covers },
    width,
    bodyTop,
    totalHeight: Math.max(st.h * k + 4, turret ? turret.y + 50 : 0),
    plinth: { x: 0, y: 0, w: width, h: 0 },
    floors: st.floors.map((f) => ({ x: 0, y: 0, w: width, h: f.feet * k })),
    battlement: { x: 0, y: bodyTop, w: width, h: 0 },
    slots,
    gate,
    tower: null,
    turret,
    cannon,
    frontX: front + 6,
    ...stats(p),
  };
}

export function computeWallLayout(p: WallProgress): WallLayout {
  const staged = STAGED_WALLS[p.tier];
  if (staged) return computeStageLayout(p, staged);
  const width = WALL_WIDTH[p.tier];
  const floors: Rect[] = [];
  for (let i = 0; i < p.floors; i++) {
    floors.push({ x: 0, y: PLINTH_H + i * FLOOR_H, w: width, h: FLOOR_H });
  }
  const bodyTop = PLINTH_H + p.floors * FLOOR_H;
  const battlement: Rect = { x: 0, y: bodyTop, w: width, h: BATTLEMENT_H };

  const slots: WallSlot[] = [];
  for (let f = 0; f < p.floors; f++) {
    for (let i = 0; i < SLOTS_PER_FLOOR; i++) {
      slots.push({ id: slotId(f, i), floor: f, x: width * (0.3 + 0.4 * i), y: PLINTH_H + f * FLOOR_H + 12 });
    }
  }

  const { gate: gateLv, tower: towerLv, turret: turretLv, cannon: cannonLv } = p.facilities;
  const tower: Rect | null = towerLv > 0 ? { x: 0, y: bodyTop + BATTLEMENT_H * 0.3, w: 74, h: 112 } : null;
  if (tower) slots.push({ id: slotId(-1, 0), floor: -1, x: tower.x + tower.w / 2, y: tower.y + tower.h * 0.42 });

  const gate: Rect | null = gateLv > 0 ? { x: width - 4, y: 0, w: 24, h: 50 + p.tier * 4 } : null;
  const turret = turretLv > 0 ? { x: width - 26, y: bodyTop + BATTLEMENT_H * 0.5 } : null;
  const cannon = cannonLv > 0 ? { x: width + 6, y: bodyTop - FLOOR_H * 0.45 } : null;

  const totalHeight = Math.max(bodyTop + BATTLEMENT_H, tower ? tower.y + tower.h + 24 : 0, turret ? turret.y + 50 : 0);

  return {
    tier: p.tier,
    stage: null,
    width,
    bodyTop,
    totalHeight,
    plinth: { x: -4, y: 0, w: width + 8, h: PLINTH_H },
    floors,
    battlement,
    slots,
    gate,
    tower,
    turret,
    cannon,
    frontX: width + (gate ? 16 : 6),
    maxHp: Math.round(TIER_BASE_HP[p.tier] * (1 + TIER_LEVEL_HP_STEP * p.level) * (1 + 0.15 * (p.floors - 1))),
    armor: TIER_ARMOR[p.tier],
    gateMaxHp: gateMaxHp(gateLv, p.tier),
    rangeMul: 1 + towerLv * TOWER_RANGE_BONUS_PER_LEVEL,
  };
}

export function canLevelWall(p: WallProgress): boolean {
  return !(p.tier === MAX_TIER && p.level === LEVELS_PER_TIER - 1);
}

/** Next state after one 재질 강화 click; evolving resets level and keeps floors/facilities. */
export function nextWallLevel(p: WallProgress): { next: WallProgress; evolved: boolean } {
  if (p.level < LEVELS_PER_TIER - 1) return { next: { ...p, level: p.level + 1 }, evolved: false };
  const tier = Math.min(MAX_TIER, p.tier + 1) as WallTier;
  return { next: { ...p, tier, level: 0 }, evolved: tier !== p.tier };
}

export function maxFloors(p: WallProgress): number {
  return TIER_MAX_FLOORS[p.tier];
}
