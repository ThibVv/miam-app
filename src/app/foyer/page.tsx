import { redirect } from "next/navigation";

/** Ancienne adresse : tout le foyer se gère maintenant depuis le compte. */
export default function HouseholdPage() {
  redirect("/compte");
}
