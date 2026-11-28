// Shared ingredient catalog — battle drops (tied to a monster kind) and farm crops feed
// the same inventory (SaveData.ingredients) and the same recipe list.
import type { IngredientKind } from "../types";

export type IngredientDef = {
  name: string;
  /** Which monster kind drops this, if any (battle-sourced ingredients only). */
  fromMonster?: "carrot" | "potato" | "mushroom" | "chick" | "bee";
};

export const INGREDIENTS: Record<IngredientKind, IngredientDef> = {
  carrot: { name: "당근", fromMonster: "carrot" },
  potato: { name: "감자", fromMonster: "potato" },
  mushroom: { name: "버섯", fromMonster: "mushroom" },
  egg: { name: "달걀", fromMonster: "chick" },
  honey: { name: "꿀", fromMonster: "bee" },
  wheat: { name: "밀" },
  tomato: { name: "토마토" },
  berry: { name: "베리" },
};
