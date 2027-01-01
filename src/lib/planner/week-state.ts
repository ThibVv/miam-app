import { mentionsIngredient } from "@/lib/units";
import type { Person, Slot } from "@/lib/types";

/** Un repas déjà pris : qui, quand. */
export interface Occupied {
  personId: string;
  day: number;
  slot: string;
}

interface Meal {
  recipe_id: string;
  day: number;
  slot: Slot;
  eaters?: string[] | null;
}

const eatersOf = (meal: Meal, people: { id: string }[]) => (meal.eaters?.length ? meal.eaters : people.map((p) => p.id));

/** Les créneaux midi / soir déjà occupés, personne par personne. */
export function occupiedBy(meals: Meal[], people: { id: string }[]): Occupied[] {
  return meals.filter((m) => m.slot !== "extra").flatMap((m) => eatersOf(m, people).map((personId) => ({ personId, day: m.day, slot: m.slot })));
}

/** Pour chaque recette de la semaine, les personnes qui la mangent. */
export function plannedFor(meals: Meal[], people: { id: string }[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const m of meals) out[m.recipe_id] = [...new Set([...(out[m.recipe_id] ?? []), ...eatersOf(m, people)])];
  return out;
}

export interface Conflict {
  personId: string;
  word: string;
}

/** Qui n'aime pas un des ingrédients, et lequel. */
export function conflictsOf(recipe: { recipe_ingredients: { name: string }[] }, people: Pick<Person, "id" | "dislikes">[]): Conflict[] {
  return people.flatMap((p) => p.dislikes.filter((d) => recipe.recipe_ingredients.some((i) => mentionsIngredient(i.name, d))).map((word) => ({ personId: p.id, word })));
}
