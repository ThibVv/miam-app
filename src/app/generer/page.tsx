import Link from "next/link";
import { getContext, getLatestPlan, getPantry, getRecipeFacets, getRecipeSummaries } from "@/lib/data";
import { criteriaFor } from "@/lib/planner/criteria";
import { occupiedBy, plannedFor } from "@/lib/planner/week-state";
import { formatWeekRange, upcomingMonday } from "@/lib/week";
import { AppShell, PageHeader } from "@/components/ui";
import { GenerateForm } from "./GenerateForm";
import { MoodComposer } from "./MoodComposer";

export default async function GeneratePage({ searchParams }: PageProps<"/generer">) {
  const { mode } = await searchParams;
  const manual = mode === "envie";
  // Les recettes (version légère) ne servent qu'à « Selon une envie » ; l'onglet automatique se contente des tags
  // Seuls ceux qui mangent à la maison : une personne partie ne compte plus
  const [{ diners: people }, { tags, counts }, latest, pantry, recipes] = await Promise.all([
    getContext(),
    getRecipeFacets(),
    getLatestPlan(),
    getPantry(),
    manual ? getRecipeSummaries() : [],
  ]);
  const weekStart = upcomingMonday();
  // On repart des critères de la dernière génération ; les envies par défaut viennent des préférences.
  // Les repas hors de la maison ne valent que pour leur semaine.
  const sameWeek = latest?.week_start === weekStart;
  const initial = { ...criteriaFor(people, latest?.criteria), skipSlots: sameWeek ? (latest?.criteria.skipSlots ?? []) : [] };

  // La semaine en cours de composition, pour savoir qui a déjà quels repas
  const current = latest?.week_start === weekStart ? latest : null;
  const meals = current?.plan_meals ?? [];

  return (
    <AppShell>
      <PageHeader kicker={`Semaine du ${formatWeekRange(weekStart)}`} title="Générer" />

      <div role="tablist" aria-label="Façon de préparer la semaine" className="grid grid-cols-2 gap-1 rounded-xl bg-[#e4e7e1] p-1">
        <Link
          href="/generer"
          replace
          role="tab"
          aria-selected={!manual}
          className={`flex min-h-11 items-center justify-center rounded-[9px] text-sm ${!manual ? "bg-surface font-semibold" : "font-medium text-ink-2"}`}
        >
          Automatique
        </Link>
        <Link
          href="/generer?mode=envie"
          replace
          role="tab"
          aria-selected={manual}
          className={`flex min-h-11 items-center justify-center rounded-[9px] text-sm ${manual ? "bg-surface font-semibold" : "font-medium text-ink-2"}`}
        >
          Selon une envie
        </Link>
      </div>

      {manual ? (
        <MoodComposer
          recipes={recipes}
          people={people}
          weekStart={weekStart}
          occupied={occupiedBy(meals, people)}
          inPlan={plannedFor(meals, people)}
          hasPlan={!!current}
          skip={current?.criteria.skipSlots ?? []}
        />
      ) : (
        <GenerateForm
          people={people}
          tags={tags}
          initial={initial}
          weekStart={weekStart}
          recipeCount={counts.plat}
          extrasAvailable={{ "petit-dej": counts["petit-dej"], gouter: counts.gouter }}
          pantry={pantry}
        />
      )}
    </AppShell>
  );
}
