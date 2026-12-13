-- Miam : le compte.
-- Une photo de profil par personne, et « mange à la maison » : une personne qui ne mange
-- plus avec le foyer (partie, absente longtemps) reste listée mais ne compte plus dans les repas.
-- Ne supprime aucune donnée, peut être relancée sans risque.

alter table public.household_people add column if not exists avatar_url text;
alter table public.household_people add column if not exists active boolean not null default true;
