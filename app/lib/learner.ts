"use client";

import { useState, useSyncExternalStore } from "react";
import { organIds, type OrganId } from "./anatomy-data";

type Learner = { name: string; favorites: OrganId[] };
const empty: Learner = { name: "", favorites: [] };
const storageKey = "anatomy-learner-v1";
const changeEvent = "anatomy-learner-changed";
export const learnerNameLimit = 40;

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
  try { return localStorage.getItem(storageKey); }
  catch { return null; }
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) notify();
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
  const [inMemory, setInMemory] = useState<Learner | null>(null);
  const learner = inMemory ?? parseLearner(raw);

  const update = (change: (current: Learner) => Learner) => {
    const updated = change(inMemory ?? parseLearner(readLearner()));
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setInMemory(null);
      window.dispatchEvent(new Event(changeEvent));
      return true;
    } catch {
      setInMemory(updated);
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
