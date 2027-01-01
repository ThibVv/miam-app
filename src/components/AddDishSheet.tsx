"use client";

import { useEffect, useState, useTransition } from "react";
import { addDishToWeek } from "@/app/actions";
import { DAYS, MEAL_SLOTS, type Category, type Person } from "@/lib/types";
import { formatScale } from "@/lib/planner/shopping";
import { conflictsOf, type Occupied } from "@/lib/planner/week-state";
import { formatWeekRange } from "@/lib/week";
import type { SkipSlot } from "@/components/HomeMealsGrid";
import { Avatar } from "@/components/Avatar";
import { RecipePhoto } from "@/components/RecipePhoto";

export interface DishToAdd {
  id: string;
  name: string;
  category: Category;
  servings: number;
  fridge_days: number;
  freezable: boolean;
  image_url?: string | null;
  recipe_ingredients: { name: string }[];
}

function slotName(day: number, slot: string) {
  return `${DAYS[day].toLowerCase()} ${slot}`;
}

/** Ajouter un plat à la semaine : pour qui, combien de repas, et quand. */
export function AddDishSheet({
  recipe,
  people,
  weekStart,
  occupied,
  skip,
  onClose,
  onAdded,
  onOther,
}: {
  recipe: DishToAdd;
  people: Person[];
  weekStart: string;
  occupied: Occupied[];
  skip: SkipSlot[];
  onClose: () => void;
  onAdded: (text: string) => void;
  /** Ouvre les autres façons d'ajouter (remplacer un repas, cuisiner en plus) */
  onOther?: () => void;
}) {
  const conflicts = conflictsOf(recipe, people);
  // Personne n'est coché d'avance : toucher son nom l'ajoute, au lieu de le retirer
  const [eaters, setEaters] = useState<string[]>(people.length === 1 ? [people[0].id] : []);
  const [mealsEach, setMealsEach] = useState(2);
  const [choose, setChoose] = useState(false);
  const [slots, setSlots] = useState<{ day: number; slot: "midi" | "soir" }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isDish = recipe.category === "plat";
  const everyone = eaters.length === people.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const freeAt = (day: number, slot: string) => eaters.filter((id) => !occupied.some((o) => o.personId === id && o.day === day && o.slot === slot));
  const parts = choose ? slots.reduce((n, s) => n + freeAt(s.day, s.slot).length, 0) : eaters.length * mealsEach;
  const scale = formatScale(parts / recipe.servings);

  function submit() {
    setError(null);
    start(async () => {
      const res = await addDishToWeek(weekStart, recipe.id, eaters, mealsEach, isDish && choose ? slots : undefined);
      if (res.error) {
        setError(res.error);
        return;
      }
      const where = res.placed?.length ? ` : ${[...new Set(res.placed.map((p) => slotName(p.day, p.slot)))].join(", ")}` : " en plus de la semaine";
      const names = people.filter((p) => eaters.includes(p.id)).map((p) => p.name);
      const who = people.length > 1 && !everyone ? ` pour ${names.join(" et ")}` : "";
      onAdded(`${recipe.name} ajouté${who}${where}.`);
    });
  }

  // Chaque personne se coche à part (2 sur 3, par exemple) ; « tout le monde » coche tout d'un coup
  const toggle = (id: string) => setEaters((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : people.map((p) => p.id).filter((x) => x === id || cur.includes(x))));
  const allLabel = people.length === 2 ? "Vous deux" : "Tout le monde";

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute inset-0 animate-[fade_0.2s_ease] bg-[#17201a]/45" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Ajouter ${recipe.name}`}
        className="relative flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-[22px] bg-ground px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(23,32,26,0.25)] animate-[slide-up_0.28s_cubic-bezier(0.22,0.8,0.3,1)]"
      >
        <span aria-hidden className="mx-auto h-1 w-10 shrink-0 rounded-full bg-[#c9cfc8]" />
        <div className="flex items-start gap-3">
          <RecipePhoto name={recipe.name} url={recipe.image_url} className="size-14 shrink-0 rounded-xl" glyph={20} sizes="56px" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 className="font-display text-xl leading-tight font-bold">{recipe.name}</h2>
            <span className="text-[13px] text-muted">
              Semaine du {formatWeekRange(weekStart)} · {recipe.freezable ? "se congèle" : `frigo ${recipe.fridge_days} jours`}
            </span>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary min-h-9 shrink-0 px-2.5 text-xs">
            Annuler
          </button>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 flex w-full items-center justify-between text-[15px] font-semibold">
            Pour qui ?
            {people.length > 1 && (
              <button
                type="button"
                aria-pressed={everyone}
                onClick={() => setEaters(people.map((p) => p.id))}
                className={`min-h-8 rounded-full border px-3 text-xs font-semibold ${everyone ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink-2"}`}
              >
                {allLabel}
              </button>
            )}
          </legend>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(people.length, 3)}, minmax(0, 1fr))` }}>
            {people.map((p) => {
              const on = eaters.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(p.id)}
                  className={`relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-[14px] border px-1 text-[13px] ${on ? "border-2 border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-surface font-medium"}`}
                >
                  {on && (
                    <span aria-hidden className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] text-white">
                      ✓
                    </span>
                  )}
                  <Avatar person={p} size={24} />
                  <span className="max-w-full truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
          {people.length > 1 && <span className="text-xs text-muted">Touchez votre nom : le plat n&apos;est ajouté que pour les personnes cochées.</span>}
          {conflicts.some((c) => eaters.includes(c.personId)) && (
            <span className="text-xs text-warn">
              {conflicts
                .filter((c) => eaters.includes(c.personId))
                .map((c) => `${people.find((p) => p.id === c.personId)?.name} n'aime pas : ${c.word}`)
                .join(" · ")}
            </span>
          )}
        </fieldset>

        {isDish ? (
          <>
            {!choose && (
              <div className="flex flex-col gap-2">
                <span className="text-[15px] font-semibold">{eaters.length > 1 ? "Combien de repas chacun ?" : "Combien de repas ?"}</span>
                <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface py-2 pr-2 pl-3.5">
                  <span className="flex flex-1 flex-col">
                    <span className="text-[15px] font-medium">{mealsEach} repas</span>
                    <span className="text-xs text-muted">
                      {eaters.length ? (
                        <>
                          {parts} part{parts > 1 ? "s" : ""} en tout → <strong className="text-ink">recette {scale}</strong>
                        </>
                      ) : (
                        "Choisissez d'abord pour qui"
                      )}
                    </span>
                  </span>
                  <span className="flex items-center rounded-xl border border-line">
                    <button
                      type="button"
                      aria-label="Un repas de moins"
                      disabled={mealsEach <= 1}
                      onClick={() => setMealsEach((n) => n - 1)}
                      className="size-11 text-xl text-brand disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-5 text-center font-bold">{mealsEach}</span>
                    <button type="button" aria-label="Un repas de plus" disabled={mealsEach >= 5} onClick={() => setMealsEach((n) => n + 1)} className="size-11 text-xl text-brand disabled:opacity-40">
                      +
                    </button>
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="text-[15px] font-semibold">Quand ?</span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#e4e7e1] p-1">
                {[
                  [false, "Placer pour moi"],
                  [true, "Choisir les jours"],
                ].map(([value, label]) => (
                  <button
                    key={String(value)}
                    type="button"
                    aria-pressed={choose === value}
                    onClick={() => setChoose(value as boolean)}
                    className={`min-h-10 rounded-[9px] text-[13px] ${choose === value ? "bg-surface font-semibold" : "font-medium text-ink-2"}`}
                  >
                    {label as string}
                  </button>
                ))}
              </div>
              {choose ? (
                <div className="grid grid-cols-5 gap-1.5">
                  {DAYS.map((day, d) => (
                    <div key={day} className="flex flex-col gap-1">
                      <span className="text-center text-[11px] text-muted">{day.slice(0, 3)}</span>
                      {MEAL_SLOTS.map((slot) => {
                        const away = skip.some((k) => k.day === d && k.slot === slot);
                        const free = away ? [] : freeAt(d, slot);
                        const on = slots.some((s) => s.day === d && s.slot === slot);
                        const late = !recipe.freezable && d + 1 > recipe.fridge_days;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={!free.length}
                            aria-pressed={on}
                            aria-label={`${slotName(d, slot)}${away ? " : pas à la maison" : free.length ? "" : " : déjà pris"}${late ? " : ne tient pas jusque-là" : ""}`}
                            onClick={() => setSlots((cur) => (on ? cur.filter((s) => !(s.day === d && s.slot === slot)) : [...cur, { day: d, slot: slot as "midi" | "soir" }]))}
                            className={`min-h-10 rounded-lg border text-[11px] capitalize disabled:border-dashed disabled:text-[#9aa29c] ${
                              on ? "border-brand bg-brand font-semibold text-white" : late ? "border-warn/40 bg-warn-soft text-warn" : "border-line bg-surface"
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-muted">
                  {recipe.freezable || recipe.fridge_days >= 5 ? "Il se garde : Miam le met plutôt en fin de semaine." : `Il tient ${recipe.fridge_days} jours : Miam le met en début de semaine.`}
                </span>
              )}
            </div>
          </>
        ) : (
          <span className="text-[13px] text-muted">Ajouté en plus des repas, cuisiné une fois (recette telle qu&apos;écrite).</span>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
            {error}
          </p>
        )}
        <button type="button" onClick={submit} disabled={pending || !eaters.length || (isDish && choose && !slots.length)} className="btn-primary">
          {pending ? "Ajout…" : eaters.length ? "Ajouter à la semaine" : "Choisissez pour qui"}
        </button>
        {onOther && (
          <button type="button" onClick={onOther} className="min-h-11 text-sm font-medium text-brand underline">
            Remplacer un repas ou cuisiner en plus
          </button>
        )}
      </div>
    </div>
  );
}
