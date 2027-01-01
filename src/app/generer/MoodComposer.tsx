"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState, useTransition } from "react";
import { completeWeekAuto, setWeekSkipSlots } from "@/app/actions";
import { HomeMealsGrid, type SkipSlot } from "@/components/HomeMealsGrid";
import { CATEGORIES, type Category, type Person, type RecipeSummary } from "@/lib/types";
import { searchByMood, understandMood } from "@/lib/planner/mood";
import { conflictsOf, type Occupied } from "@/lib/planner/week-state";
import { AddDishSheet } from "@/components/AddDishSheet";
import { Avatar } from "@/components/Avatar";
import { RecipePhoto } from "@/components/RecipePhoto";
import { PlusIcon, SearchIcon } from "@/components/icons";

const MEALS_PER_PERSON = 10;
/** Recettes affichées d'un coup ; « Voir plus » ajoute la suite */
const PAGE = 30;
/** Filtres proposés, s'ils existent dans la bibliothèque */
const FILTER_TAGS = ["comfort food", "express", "léger", "protéiné", "épicé", "végé", "poisson", "volaille", "bœuf", "asiatique", "pâtes & italien", "au four", "mijoté", "one pot"];

function FilterChip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 shrink-0 rounded-full border px-3.5 text-[13px] ${on ? "border-brand bg-brand font-semibold text-white" : "border-line bg-surface font-medium text-ink-2"}`}
    >
      {label}
    </button>
  );
}

/** Composer la semaine plat par plat : toute la bibliothèque, filtrée par une envie, un mot ou un ingrédient. */
export function MoodComposer({
  recipes,
  people,
  weekStart,
  occupied,
  inPlan,
  hasPlan,
  skip,
}: {
  recipes: RecipeSummary[];
  people: Person[];
  weekStart: string;
  occupied: Occupied[];
  /** Recette → personnes pour qui elle est déjà prévue */
  inPlan: Record<string, string[]>;
  hasPlan: boolean;
  skip: SkipSlot[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("plat");
  const [tag, setTag] = useState<string | null>(null);
  const [freezable, setFreezable] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [adding, setAdding] = useState<RecipeSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [completing, startComplete] = useTransition();

  const [skipping, startSkip] = useTransition();
  const homeMeals = MEALS_PER_PERSON - skip.length;
  const covered = (personId: string) => occupied.filter((o) => o.personId === personId).length;
  const anyFree = people.some((p) => covered(p.id) < homeMeals);

  const tags = useMemo(() => FILTER_TAGS.filter((t) => recipes.some((r) => r.category === category && r.tags.includes(t))), [recipes, category]);
  // La recherche se fait dans le téléphone, à chaque lettre : rien à valider, rien à attendre
  const search = useDeferredValue(query);
  const { results, moods } = useMemo(() => {
    const pool = recipes.filter((r) => r.category === category && (!tag || r.tags.includes(tag)) && (!freezable || r.freezable));
    const understood = understandMood(search);
    const row = (recipe: RecipeSummary, reasons: string[]) => ({ recipe, reasons, conflicts: conflictsOf(recipe, people) });
    if (!understood.tags.length && !understood.terms.length) return { results: pool.map((r) => row(r, [])), moods: [] };
    const byId = new Map(pool.map((r) => [r.id, r]));
    return { results: searchByMood(search, pool).matches.map((m) => row(byId.get(m.id)!, m.reasons)), moods: understood.tags };
  }, [recipes, people, category, tag, freezable, search]);

  function complete() {
    setWarnings([]);
    startComplete(async () => {
      const res = await completeWeekAuto(weekStart);
      if (res.error || res.warnings.length) setWarnings([res.error, ...res.warnings].filter(Boolean) as string[]);
      else router.push("/");
    });
  }

  return (
    <>
      <section className="card flex flex-col gap-2 p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold">Repas couverts</h2>
          {hasPlan && (
            <Link href="/" className="text-xs font-semibold text-brand">
              Voir la semaine
            </Link>
          )}
        </div>
        {people.map((p) => {
          const n = Math.min(covered(p.id), homeMeals);
          return (
            <div key={p.id} className="flex items-center gap-2">
              <Avatar person={p} size={22} />
              <span className="sr-only">{p.name}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-chip" aria-hidden>
                <span className="block h-full rounded-full transition-[width]" style={{ width: `${(n / Math.max(homeMeals, 1)) * 100}%`, background: p.color }} />
              </span>
              <span className="w-12 text-right text-xs font-semibold">
                {n} / {homeMeals}
              </span>
            </div>
          );
        })}
      </section>

      <details className="card group p-3.5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between text-[13px] font-semibold">
          Repas à la maison
          <span className="text-xs font-normal text-muted">{skip.length ? `${skip.length} hors maison` : "tous"}</span>
        </summary>
        <div className="mt-3">
          <HomeMealsGrid skip={skip} disabled={skipping} onChange={(next) => startSkip(() => setWeekSkipSlots(weekStart, next))} />
        </div>
      </details>

      {warnings.length > 0 && (
        <div role="status" className="flex flex-col gap-1 rounded-xl bg-warn-soft px-3 py-2.5 text-sm text-warn">
          {warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
          <Link href="/" className="font-semibold underline">
            Voir la semaine
          </Link>
        </div>
      )}

      {anyFree && (
        <button type="button" onClick={complete} disabled={completing} className="btn-secondary">
          {completing ? "On complète…" : hasPlan ? "Compléter le reste automatiquement" : "Tout générer automatiquement"}
        </button>
      )}

      <section className="flex flex-col gap-2.5">
        <label htmlFor="envie" className="text-[15px] font-semibold">
          De quoi avez-vous envie ?
        </label>
        <span className="flex min-h-[52px] items-center gap-2.5 rounded-[14px] border-2 border-line bg-surface px-3.5 focus-within:border-brand">
          <SearchIcon size={18} />
          <input
            id="envie"
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
            placeholder="Saumon, curry, réconfortant…"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
          />
        </span>

        <div role="group" aria-label="Type de recette" className="grid grid-cols-3 gap-1 rounded-xl bg-[#e4e7e1] p-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              aria-pressed={category === c.value}
              onClick={() => {
                setCategory(c.value);
                setTag(null);
                setShown(PAGE);
              }}
              className={`min-h-10 rounded-[9px] text-sm ${category === c.value ? "bg-surface font-semibold" : "font-medium text-ink-2"}`}
            >
              {c.label} <span className="text-xs text-muted">{recipes.filter((r) => r.category === c.value).length}</span>
            </button>
          ))}
        </div>

        <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1">
          {tags.map((t) => (
            <FilterChip
              key={t}
              label={t}
              on={tag === t}
              onClick={() => {
                setTag(tag === t ? null : t);
                setShown(PAGE);
              }}
            />
          ))}
          <FilterChip
            label="congélable"
            on={freezable}
            onClick={() => {
              setFreezable(!freezable);
              setShown(PAGE);
            }}
          />
        </div>
      </section>

      {notice && (
        <p role="status" className="sticky top-2 z-10 flex items-center justify-between gap-3 rounded-xl bg-brand-soft px-3 py-2.5 text-sm text-brand-dark shadow-[0_2px_10px_rgba(23,32,26,0.12)]">
          {notice}
          <button type="button" aria-label="Fermer" onClick={() => setNotice(null)} className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center text-lg">
            ×
          </button>
        </p>
      )}

      <section className="flex flex-col gap-2">
        <p aria-live="polite" className="text-xs text-muted">
          {results.length} recette{results.length > 1 ? "s" : ""}
          {moods.length > 0 && ` · envie comprise : ${moods.join(", ")}`}
        </p>
        {!results.length && <p className="py-4 text-center text-sm text-muted">Aucune recette ne correspond. Essayez un autre mot ou retirez un filtre.</p>}
        {results.slice(0, shown).map(({ recipe: r, reasons, conflicts }, i) => {
          const planned = (inPlan[r.id] ?? []).flatMap((id) => people.find((p) => p.id === id)?.name ?? []);
          return (
            <article key={r.id} className="card flex items-center gap-3 rounded-[14px] p-2.5">
              <RecipePhoto name={r.name} url={r.image_url} index={i} className="size-14 shrink-0 rounded-[10px]" glyph={20} sizes="56px" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <Link href={`/recettes/${r.id}`} className="truncate text-[15px] font-semibold hover:underline">
                  {r.name}
                </Link>
                <span className="truncate text-xs text-muted">{[...(reasons.length ? reasons : r.tags.slice(0, 2)), r.freezable ? "se congèle" : `frigo ${r.fridge_days} j`].join(" · ")}</span>
                {planned.length > 0 && <span className="truncate text-[11px] font-semibold text-brand-dark">✓ Prévu pour {planned.join(", ")}</span>}
                {conflicts.length > 0 && (
                  <span className="truncate text-[11px] text-warn">{conflicts.map((c) => `${people.find((p) => p.id === c.personId)?.name} n'aime pas : ${c.word}`).join(" · ")}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  setAdding(r);
                }}
                aria-label={`Ajouter ${r.name} à la semaine`}
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl active:scale-95 ${planned.length ? "bg-brand-soft text-brand-dark" : "bg-brand text-white"}`}
              >
                <PlusIcon size={20} />
              </button>
            </article>
          );
        })}
        {results.length > shown && (
          <button type="button" onClick={() => setShown(shown + PAGE)} className="btn-secondary">
            Voir plus ({results.length - shown})
          </button>
        )}
      </section>

      {adding && (
        <AddDishSheet
          recipe={adding}
          people={people}
          weekStart={weekStart}
          occupied={occupied}
          skip={skip}
          onClose={() => setAdding(null)}
          onAdded={(text) => {
            setAdding(null);
            setNotice(text);
          }}
        />
      )}
    </>
  );
}
