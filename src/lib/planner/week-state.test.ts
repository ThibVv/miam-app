import { describe, expect, it } from "vitest";
import { conflictsOf, occupiedBy, plannedFor } from "@/lib/planner/week-state";

const people = [
  { id: "m", dislikes: ["coriandre"] },
  { id: "t", dislikes: [] },
];
const meals = [
  { recipe_id: "saumon", day: 0, slot: "midi" as const, eaters: ["m"] },
  { recipe_id: "dahl", day: 0, slot: "soir" as const, eaters: [] },
  { recipe_id: "gaufres", day: 0, slot: "extra" as const, eaters: ["t"] },
];

describe("état de la semaine", () => {
  it("un plat pour une seule personne laisse l'autre libre", () => {
    expect(occupiedBy(meals, people)).toEqual([
      { personId: "m", day: 0, slot: "midi" },
      { personId: "m", day: 0, slot: "soir" },
      { personId: "t", day: 0, slot: "soir" },
    ]);
  });

  it("dit pour qui chaque recette est prévue", () => {
    expect(plannedFor(meals, people)).toEqual({ saumon: ["m"], dahl: ["m", "t"], gaufres: ["t"] });
  });

  it("signale l'ingrédient que quelqu'un n'aime pas", () => {
    expect(conflictsOf({ recipe_ingredients: [{ name: "Coriandre fraîche" }] }, people)).toEqual([{ personId: "m", word: "coriandre" }]);
  });
});
