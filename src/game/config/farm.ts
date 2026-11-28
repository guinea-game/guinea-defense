// Farm: a handful of crop kinds, each a flat grow-time + yield. Plots are a fixed-size
// array on SaveData (src/game/engine/world.ts defaultSave), no per-plot unlock cost for v1.
import type { CropKind } from "../types";

export type CropDef = {
  name: string;
  growSec: number;
  plantCost: number;
  yield: number;
};

export const CROPS: Record<CropKind, CropDef> = {
  wheat: { name: "밀", growSec: 45, plantCost: 5, yield: 3 },
  tomato: { name: "토마토", growSec: 90, plantCost: 8, yield: 2 },
  berry: { name: "베리", growSec: 150, plantCost: 12, yield: 2 },
};

export const FARM_PLOT_COUNT = 4;
