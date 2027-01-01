import Link from "next/link";
import type { Person } from "@/lib/types";
import { getContext } from "@/lib/data";
import { Avatar } from "@/components/Avatar";
import { BottomNav } from "@/components/BottomNav";
import { WhatsNew } from "@/components/WhatsNew";
import { FestiveTop } from "@/components/festive/Decorations";
import { NewYearOpening } from "@/components/festive/Fireworks";

export { Avatar };

export async function AppShell({ children }: { children: React.ReactNode }) {
  // Déjà lu par la page (cache de la requête) : la photo du compte sert d'icône dans la barre du bas
  const { people, meId } = await getContext();
  const me = people.find((p) => p.id === meId);
  return (
    <>
      <main className="page-enter mx-auto flex min-h-dvh max-w-md flex-col gap-3.5 px-5 pt-6 pb-28">
        <FestiveTop />
        {children}
      </main>
      <BottomNav me={me ? { name: me.name, color: me.color, avatar_url: me.avatar_url ?? null } : undefined} />
      <NewYearOpening />
      <WhatsNew />
    </>
  );
}

export function PageHeader({ kicker, title, action }: { kicker?: string; title: string; action?: React.ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        {kicker && <span className="text-[13px] font-medium text-muted">{kicker}</span>}
        <h1 className="font-display text-[30px] leading-tight font-bold tracking-[-0.5px]">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function PeopleBadge({ people }: { people: Person[] }) {
  return (
    <Link href="/compte" aria-label="Compte, foyer et préférences" className="flex min-h-11 items-center">
      {people.map((p, i) => (
        <span key={p.id} className={`rounded-full border-2 border-ground ${i ? "-ml-2" : ""}`}>
          <Avatar person={p} size={34} />
        </span>
      ))}
    </Link>
  );
}

/** Bloc gris animé, affiché le temps que les données arrivent. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`skeleton block ${className}`} />;
}

/**
 * Squelette d'une page : la navigation et le titre restent en place,
 * seul le contenu est remplacé — le changement d'onglet paraît immédiat.
 *
 * Il ne lit surtout pas le compte : il s'affiche aussi devant /connexion et /foyer/nouveau,
 * où `getContext` redirige… vers ces mêmes pages, en boucle.
 */
export function PageSkeleton({ title, cards = 4, height = "h-20" }: { title: string; cards?: number; height?: string }) {
  return (
    <>
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3.5 px-5 pt-6 pb-28">
        <FestiveTop />
        <header className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-28" />
          <h1 className="font-display text-[30px] leading-tight font-bold tracking-[-0.5px] text-[#c9cfc8]">{title}</h1>
        </header>
        <span className="sr-only" role="status">
          Chargement…
        </span>
        {Array.from({ length: cards }, (_, i) => (
          <Skeleton key={i} className={`${height} rounded-[14px]`} />
        ))}
      </main>
      <BottomNav />
    </>
  );
}

export function EmptyState({ title, text, href, cta }: { title: string; text: string; href: string; cta: string }) {
  return (
    <div className="card flex flex-col items-start gap-3 p-5">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="text-sm text-muted">{text}</p>
      <Link href={href} className="btn-primary min-h-11 text-sm">
        {cta}
      </Link>
    </div>
  );
}
