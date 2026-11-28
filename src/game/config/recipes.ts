// Restaurant recipes — the main gold source outside combat. Each mixes one battle-drop
// ingredient with one farm-grown ingredient, so both sources of ingredients matter.
import type { DishKind, IngredientKind } from "../types";

export type RecipeDef = {
  name: string;
  needs: Partial<Record<IngredientKind, number>>;
  sellPrice: number;
};

export const RECIPES: Record<DishKind, RecipeDef> = {
  veggieSoup: { name: "야채수프", needs: { carrot: 2, potato: 1 }, sellPrice: 35 },
  grilledMushroom: { name: "버섯구이", needs: { mushroom: 2, wheat: 1 }, sellPrice: 30 },
  omelette: { name: "오믈렛", needs: { egg: 2, tomato: 1 }, sellPrice: 45 },
  honeyBread: { name: "꿀빵", needs: { honey: 1, wheat: 2 }, sellPrice: 50 },
  berryTart: { name: "베리타르트", needs: { berry: 2, egg: 1 }, sellPrice: 55 },
};

export function canCook(ingredients: Record<IngredientKind, number>, dish: DishKind): boolean {
  const needs = RECIPES[dish].needs;
  return Object.entries(needs).every(([kind, qty]) => ingredients[kind as IngredientKind] >= (qty ?? 0));
}
