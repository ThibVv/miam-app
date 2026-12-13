import Image from "next/image";
import type { Person } from "@/lib/types";

/** Pastille d'une personne : sa photo si elle en a une, sinon son initiale sur sa couleur. */
export function Avatar({ person, size = 28 }: { person?: Pick<Person, "name" | "color" | "avatar_url">; size?: number }) {
  const initial = person?.name.trim().charAt(0).toUpperCase() || "?";
  if (person?.avatar_url) {
    return (
      <span title={person.name} aria-label={person.name} className="relative inline-flex shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size }}>
        <Image src={person.avatar_url} alt="" fill sizes={`${size * 2}px`} className="object-cover" />
      </span>
    );
  }
  return (
    <span
      title={person?.name}
      aria-label={person?.name}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, background: person?.color ?? "#5b645e" }}
    >
      {initial}
    </span>
  );
}
