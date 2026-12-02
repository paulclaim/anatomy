"use client";

import { useSyncExternalStore } from "react";
import { organIds, type OrganId } from "./anatomy-data";

export type Learner = { name: string; favorites: OrganId[] };
const empty: Learner = { name: "", favorites: [] };
export const learnerStorageKey = "anatomy-learner-v1";
const changeEvent = "anatomy-learner-changed";
export const learnerNameLimit = 40;
let unsaved: string | null = null;

export function parseLearner(raw: string | null): Learner {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object") return empty;
    const { name, favorites } = value;
    return {
      name: typeof name === "string" ? name.trim().slice(0, learnerNameLimit) : "",
      favorites: Array.isArray(favorites) ? organIds.filter((id) => favorites.includes(id)) : [],
    };
  } catch { return empty; }
}

function readLearner() {
  if (unsaved !== null) return unsaved;
  try { return localStorage.getItem(learnerStorageKey); }
  catch { return null; }
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === learnerStorageKey || event.key === null) {
      unsaved = null;
      notify();
    }
  };
  window.addEventListener(changeEvent, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(changeEvent, notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLearner() {
  const raw = useSyncExternalStore(subscribe, readLearner, () => null);
  const learner = parseLearner(raw);

  const update = (change: (current: Learner) => Learner) => {
    const updated = change(parseLearner(readLearner()));
    const rawUpdated = JSON.stringify(updated);
    try {
      localStorage.setItem(learnerStorageKey, rawUpdated);
      unsaved = null;
      window.dispatchEvent(new Event(changeEvent));
      return true;
    } catch {
      unsaved = rawUpdated;
      window.dispatchEvent(new Event(changeEvent));
      return false;
    }
  };
  return {
    learner,
    saveName: (name: string) => update((state) => ({ ...state, name: name.trim().slice(0, learnerNameLimit) })),
    toggleFavorite: (id: OrganId) => update((state) => ({
      ...state,
      favorites: state.favorites.includes(id) ? state.favorites.filter((item) => item !== id) : [...state.favorites, id],
    })),
  };
}
