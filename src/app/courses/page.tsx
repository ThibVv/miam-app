import { getContext, getLatestPlan, getShoppingItems } from "@/lib/data";
import { formatWeekRange } from "@/lib/week";
import { AppShell, EmptyState, PageHeader } from "@/components/ui";
import { ShoppingList } from "./ShoppingList";

export default async function ShoppingPage() {
  const [{ people, userId }, plan] = await Promise.all([getContext(), getLatestPlan()]);
  const items = plan ? await getShoppingItems(plan.id) : [];

  return (
    <AppShell>
      <PageHeader kicker={plan ? `Pour la semaine du ${formatWeekRange(plan.week_start)}` : undefined} title="Courses" />
      {plan ? (
        <ShoppingList planId={plan.id} initialItems={items} people={people} userId={userId} />
      ) : (
        <EmptyState title="Pas encore de liste" text="La liste de courses est créée automatiquement quand vous générez une semaine." href="/generer" cta="Générer ma semaine" />
      )}
    </AppShell>
  );
}
