"use client";

import { DAYS, MEAL_SLOTS } from "@/lib/types";

export type SkipSlot = { day: number; slot: "midi" | "soir" };

/**
 * Les repas pris à la maison cette semaine : on décoche un midi au resto, ou une journée
 * entière ailleurs, et aucun plat n'y est prévu.
 */
export function HomeMealsGrid({ skip, onChange, disabled }: { skip: SkipSlot[]; onChange: (skip: SkipSlot[]) => void; disabled?: boolean }) {
  const isSkipped = (day: number, slot: string) => skip.some((s) => s.day === day && s.slot === slot);
  const toggle = (day: number, slot: "midi" | "soir") =>
    onChange(isSkipped(day, slot) ? skip.filter((s) => !(s.day === day && s.slot === slot)) : [...skip, { day, slot }]);
  const toggleDay = (day: number) => {
    const away = MEAL_SLOTS.every((slot) => isSkipped(day, slot));
    const others = skip.filter((s) => s.day !== day);
    onChange(away ? others : [...others, ...MEAL_SLOTS.map((slot) => ({ day, slot: slot as "midi" | "soir" }))]);
  };
  const home = DAYS.length * MEAL_SLOTS.length - skip.length;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-1.5">
        {DAYS.map((label, day) => {
          const away = MEAL_SLOTS.every((slot) => isSkipped(day, slot));
          return (
            <div key={label} className="flex flex-col gap-1">
              <button
                type="button"
                disabled={disabled}
                onClick={() => toggleDay(day)}
                aria-pressed={!away}
                aria-label={`${label} : ${away ? "pas à la maison" : "à la maison"}`}
                className={`min-h-8 rounded-lg text-[12px] font-semibold ${away ? "text-muted line-through" : "text-ink"}`}
              >
                {label.slice(0, 3)}
              </button>
              {MEAL_SLOTS.map((slot) => {
                const off = isSkipped(day, slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggle(day, slot as "midi" | "soir")}
                    aria-pressed={!off}
                    aria-label={`${label} ${slot} : ${off ? "pas à la maison" : "à la maison"}`}
                    className={`min-h-10 rounded-lg border text-[11px] capitalize transition-colors ${
                      off ? "border-dashed border-line bg-transparent text-muted line-through" : "border-brand bg-brand-soft font-semibold text-brand-dark"
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      <span className="text-xs text-muted">
        {home} repas à la maison sur {DAYS.length * MEAL_SLOTS.length} · touchez un repas (ou un jour) pour le retirer
      </span>
    </div>
  );
}
