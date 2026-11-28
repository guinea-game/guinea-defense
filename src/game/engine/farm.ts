// Farm plots: plant a crop, wait growSec (real wall-clock time, same pattern as
// expedition.ts), harvest for ingredients. Fixed-size plot array, see defaultSave().
import { CROPS } from "../config/farm";
import { researchMul } from "../config/research";
import { spend } from "./economy";
import type { CropKind, World } from "../types";

export function plantCrop(w: World, plotIndex: number, crop: CropKind): boolean {
  const plot = w.save.farm.plots[plotIndex];
  if (!plot || plot.crop) return false;
  if (!spend(w, CROPS[crop].plantCost)) return false;
  w.save.farm.plots[plotIndex] = { crop, plantedAt: Date.now() };
  w.dirty = true;
  return true;
}

/** 0..1 grow progress; >= 1 means ready to harvest. */
export function plotProgress(w: World, plotIndex: number): number {
  const plot = w.save.farm.plots[plotIndex];
  if (!plot?.crop || plot.plantedAt === null) return 0;
  const grown = (Date.now() - plot.plantedAt) / 1000;
  const speedMul = researchMul(w.save.research, "fertileSoil");
  return Math.min(1, (grown * speedMul) / CROPS[plot.crop].growSec);
}

export function harvestCrop(w: World, plotIndex: number): boolean {
  const plot = w.save.farm.plots[plotIndex];
  if (!plot?.crop || plotProgress(w, plotIndex) < 1) return false;
  w.save.ingredients[plot.crop] += CROPS[plot.crop].yield;
  w.save.farm.plots[plotIndex] = { crop: null, plantedAt: null };
  w.dirty = true;
  return true;
}
