"use client";

import { useState, useTransition } from "react";
import { addPerson, removePerson, savePerson, setPersonActive, updateHousehold } from "@/app/actions";
import type { Household, Person } from "@/lib/types";
import { EquipmentPicker } from "@/components/household/EquipmentPicker";
import { PersonCard, type PersonValue } from "@/components/household/PersonCard";
import { AvatarPicker } from "@/components/household/AvatarPicker";

function PersonEditor({ person, index, isMe, householdId }: { person: Person; index: number; isMe: boolean; householdId: string }) {
  const initial: PersonValue = { name: person.name, color: person.color, likes: person.likes, dislikes: person.dislikes };
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [open, setOpen] = useState(isMe);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  const active = person.active !== false;

  function remove() {
    const warning = person.user_id
      ? `Retirer ${person.name} du foyer ? Son compte n'aura plus accès à vos semaines, recettes et courses.`
      : `Retirer ${person.name} du foyer ?`;
    if (window.confirm(warning)) start(() => removePerson(person.id));
  }

  return (
    <div className={`card flex flex-col gap-3 p-4 ${active ? "" : "opacity-75"}`}>
      <div className="flex items-start justify-between gap-3">
        <AvatarPicker person={person} householdId={householdId} size={isMe ? 64 : 48} />
        <span className="shrink-0 rounded-full bg-chip px-2.5 py-1 text-[11px] font-medium text-ink-2">
          {isMe ? "Vous" : person.user_id ? "A un compte" : "Sans compte"}
        </span>
      </div>

      {!isMe && (
        <label className="flex min-h-11 items-center justify-between gap-3 border-t border-line-soft pt-3">
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Mange à la maison</span>
            <span className="text-xs text-muted">{active ? "Compte dans les repas et les courses" : "Ne compte plus dans les repas ni les courses"}</span>
          </span>
          <input type="checkbox" checked={active} disabled={pending} onChange={(e) => start(() => setPersonActive(person.id, e.target.checked))} className="size-[22px]" />
        </label>
      )}

      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-10 items-center justify-between border-t border-line-soft pt-3 text-sm font-semibold">
        {isMe ? "Mes goûts" : `Goûts de ${person.name}`}
        <span aria-hidden className={`text-xs transition-transform ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      {open && <PersonCard index={index} value={value} onChange={setValue} onRemove={isMe ? undefined : remove} />}
      {!open && !isMe && (
        <button type="button" onClick={remove} disabled={pending} className="self-start text-xs font-medium text-warn underline">
          Retirer {person.name} du foyer
        </button>
      )}
      {dirty && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await savePerson(person.id, value);
              setSaved(value);
            })
          }
          className="btn-primary min-h-11 text-sm"
        >
          Enregistrer
        </button>
      )}
    </div>
  );
}

export function HouseholdSettings({ household, people, meId }: { household: Household; people: Person[]; meId: string }) {
  const [equipment, setEquipment] = useState(household.equipment);
  const [burners, setBurners] = useState(household.burners);
  const [newName, setNewName] = useState("");
  const [pending, start] = useTransition();
  const equipmentDirty = JSON.stringify(equipment) !== JSON.stringify(household.equipment) || burners !== household.burners;
  const me = people.find((p) => p.id === meId);
  const others = people.filter((p) => p.id !== meId);

  return (
    <>
      {me && <PersonEditor person={me} index={people.indexOf(me)} isMe householdId={household.id} />}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">Membres du foyer</h2>
        {others.map((p) => (
          <PersonEditor key={p.id} person={p} index={people.indexOf(p)} isMe={false} householdId={household.id} />
        ))}
        <div className="flex gap-2">
          <label htmlFor="add-person" className="sr-only">
            Prénom de la personne à ajouter
          </label>
          <input id="add-person" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ajouter une personne" className="field" />
          <button
            type="button"
            disabled={pending || !newName.trim()}
            onClick={() =>
              start(async () => {
                await addPerson(newName);
                setNewName("");
              })
            }
            className="btn-secondary shrink-0"
          >
            Ajouter
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">Matériel</h2>
        <EquipmentPicker value={equipment} onChange={setEquipment} burners={burners} onBurnersChange={setBurners} />
        {equipmentDirty && (
          <button type="button" disabled={pending} onClick={() => start(() => updateHousehold({ equipment, burners }))} className="btn-primary">
            Enregistrer le matériel
          </button>
        )}
      </section>
    </>
  );
}
