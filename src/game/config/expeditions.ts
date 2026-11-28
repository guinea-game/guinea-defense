// Expedition guild: a fixed list of destinations. Each run is timed (real wall-clock time,
// so it keeps progressing while the player is in Battle/Farm) and has a flat chance to
// discover a new cosmetic guinea variant not yet found.
import type { ExpeditionTargetKind, GuineaVariantKind, IngredientKind } from "../types";

export type ExpeditionDef = {
  name: string;
  durationSec: number;
  rewards: Partial<Record<IngredientKind, [number, number]>>;
  discoverChance: number;
};

export const EXPEDITIONS: Record<ExpeditionTargetKind, ExpeditionDef> = {
  forest: { name: "근교 숲", durationSec: 60, rewards: { carrot: [1, 3], mushroom: [1, 2] }, discoverChance: 0.15 },
  desert: { name: "사막 유적", durationSec: 180, rewards: { potato: [2, 4], honey: [1, 2] }, discoverChance: 0.25 },
  cave: { name: "깊은 동굴", durationSec: 420, rewards: { mushroom: [2, 5], egg: [1, 3] }, discoverChance: 0.35 },
  coast: { name: "먼 해안", durationSec: 900, rewards: { honey: [2, 4], egg: [2, 4], carrot: [1, 2] }, discoverChance: 0.5 },
};

/** Order new variants are revealed in once discovered, so "discover a new one" has a fixed pool to draw from. */
export const GUINEA_VARIANTS: GuineaVariantKind[] = ["explorer", "cowboy", "detective", "samurai", "boxer", "nurse"];
