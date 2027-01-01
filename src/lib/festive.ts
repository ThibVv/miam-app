"use client";

import { useSyncExternalStore } from "react";

/** Réglage par téléphone : « off » coupe les décorations. Nom gardé de Noël, pour que ceux qui les avaient coupées restent tranquilles. */
const PREF_KEY = "decorations-noel";
const CHANGE_EVENT = "decorations-noel-change";

/** Du lendemain des fêtes de Noël à la mi-janvier : le temps de se souhaiter la bonne année. */
export function inNewYearSeason(d = new Date()) {
  return (d.getMonth() === 11 && d.getDate() >= 27) || (d.getMonth() === 0 && d.getDate() <= 15);
}

/** L'année fêtée : celle qui arrive en décembre, celle qui commence en janvier. */
export function newYear(d = new Date()) {
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
}

function readPref(): boolean {
  try {
    return localStorage.getItem(PREF_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Décorations affichées ? Côté serveur, jamais : elles apparaissent une fois l'app chargée. */
export function useFestive(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => inNewYearSeason() && readPref(),
    () => false,
  );
}

/** Le réglage lui-même, pour l'interrupteur de la page Compte. */
export function useFestivePref(): boolean {
  return useSyncExternalStore(subscribe, readPref, () => true);
}

export function setFestivePref(on: boolean) {
  try {
    localStorage.setItem(PREF_KEY, on ? "on" : "off");
  } catch {
    // stockage indisponible : le réglage ne tiendra que le temps de la page
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
