// Restaurant: cook a dish and sell it immediately — no separate cooked-dish inventory,
// matching "조리해서 팔면 돈이 벌리는" (cook it, sell it, that's the gold).
import { RECIPES, canCook } from "../config/recipes";
import type { DishKind, IngredientKind, World } from "../types";

export { canCook };

export function cookAndSell(w: World, dish: DishKind): boolean {
  const recipe = RECIPES[dish];
  if (!canCook(w.save.ingredients, dish)) return false;
  for (const [kind, qty] of Object.entries(recipe.needs)) {
    w.save.ingredients[kind as IngredientKind] -= qty ?? 0;
  }
  w.save.gold += Math.round(recipe.sellPrice * w.layout.goldMul);
  w.dirty = true;
  return true;
}
