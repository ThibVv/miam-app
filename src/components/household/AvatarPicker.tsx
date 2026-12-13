"use client";

import { useRef, useState, useTransition } from "react";
import { removePersonAvatar, setPersonAvatar } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/images/shrink";
import type { Person } from "@/lib/types";
import { Avatar } from "@/components/Avatar";

/** La photo de profil d'une personne : touchez l'avatar pour en choisir une (galerie ou appareil photo). */
export function AvatarPicker({ person, householdId, size = 56 }: { person: Pick<Person, "id" | "name" | "color" | "avatar_url">; householdId: string; size?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const busy = uploading || pending;

  async function upload(file: File) {
    setError(null);
    setUploading(true);
    try {
      // Carrée et petite : elle s'affiche en rond, jamais plus grande qu'une vignette
      const blob = await shrinkImage(file, 512, true);
      const path = `${householdId}/profils/${person.id}-${Date.now()}.jpg`;
      const { error: sent } = await createClient().storage.from("recipe-photos").upload(path, blob, { contentType: "image/jpeg" });
      if (sent) throw new Error(sent.message);
      const res = await setPersonAvatar(person.id, path);
      if (res.error) setError(res.error);
    } catch {
      setError("Envoi impossible. Vérifiez la connexion, ou essayez une autre photo.");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-3">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={`Choisir une photo pour ${person.name}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
        }}
      />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} aria-label={`Changer la photo de ${person.name}`} className="relative shrink-0 rounded-full active:scale-95">
        <Avatar person={person} size={size} />
        <span aria-hidden className="absolute -right-0.5 -bottom-0.5 flex size-[22px] items-center justify-center rounded-full border-2 border-surface bg-brand text-[11px] text-white">
          {busy ? "…" : "✎"}
        </span>
      </button>
      <span className="flex flex-col items-start gap-0.5">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="text-sm font-semibold text-brand">
          {uploading ? "Envoi…" : person.avatar_url ? "Changer la photo" : "Ajouter une photo"}
        </button>
        {person.avatar_url && (
          <button type="button" disabled={busy} onClick={() => start(() => removePersonAvatar(person.id))} className="text-xs text-muted underline">
            Retirer
          </button>
        )}
        {error && (
          <span role="alert" className="text-xs text-warn">
            {error}
          </span>
        )}
      </span>
    </div>
  );
}
