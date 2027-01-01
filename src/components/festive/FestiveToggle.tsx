"use client";

import { inNewYearSeason, setFestivePref, useFestivePref } from "@/lib/festive";

/** Page Compte : couper (ou remettre) les décorations du Nouvel An sur ce téléphone. */
export function FestiveToggle() {
  const on = useFestivePref();
  if (!inNewYearSeason()) return null;
  return (
    <label className="card flex min-h-14 items-center justify-between gap-3 px-4 py-3">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">
          <span aria-hidden className="text-[#c99a2e]">
            ✦{" "}
          </span>
          Décorations du Nouvel An
        </span>
        <span className="text-xs text-muted">Feu d&apos;artifice, étoiles et médaillons, sur ce téléphone</span>
      </span>
      <input type="checkbox" checked={on} onChange={(e) => setFestivePref(e.target.checked)} className="size-[22px]" />
    </label>
  );
}
