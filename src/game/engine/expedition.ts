// Expedition guild: one active run at a time, timed by real wall-clock time so it keeps
// progressing while the player is elsewhere (Battle/Farm). Completing a run occasionally
// discovers a new cosmetic guinea variant (art already exists, see src/ui/kit.ts).
import { EXPEDITIONS, GUINEA_VARIANTS } from "../config/expeditions";
import { researchMul } from "../config/research";
import type { ExpeditionTargetKind, IngredientKind, World } from "../types";

export function startExpedition(w: World, target: ExpeditionTargetKind): boolean {
  if (w.save.expedition.active) return false;
  w.save.expedition = { ...w.save.expedition, active: { target, startedAt: Date.now() } };
  w.dirty = true;
  return true;
}

export function expeditionReady(w: World): boolean {
  const active = w.save.expedition.active;
  if (!active) return false;
  const def = EXPEDITIONS[active.target];
  return Date.now() - active.startedAt >= def.durationSec * 1000;
}

/** Seconds remaining, 0 if ready/no active run. */
export function expeditionRemaining(w: World): number {
  const active = w.save.expedition.active;
  if (!active) return 0;
  const def = EXPEDITIONS[active.target];
  return Math.max(0, def.durationSec - (Date.now() - active.startedAt) / 1000);
}

export function claimExpedition(w: World): boolean {
  const active = w.save.expedition.active;
  if (!active || !expeditionReady(w)) return false;
  const def = EXPEDITIONS[active.target];
  const yieldMul = researchMul(w.save.research, "expeditionGear");
  for (const [kind, range] of Object.entries(def.rewards)) {
    if (!range) continue;
    const [lo, hi] = range;
    const qty = Math.round((lo + Math.floor(Math.random() * (hi - lo + 1))) * yieldMul);
    w.save.ingredients[kind as IngredientKind] += qty;
  }
  const undiscovered = GUINEA_VARIANTS.filter((v) => !w.save.expedition.discovered.includes(v));
  const discovered = [...w.save.expedition.discovered];
  if (undiscovered.length > 0 && Math.random() < def.discoverChance) {
    discovered.push(undiscovered[Math.floor(Math.random() * undiscovered.length)]);
  }
  w.save.expedition = { active: null, discovered };
  w.dirty = true;
  return true;
}
