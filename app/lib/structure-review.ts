"use client";

import { useSyncExternalStore } from "react";
import { structureById, type OrganId } from "./anatomy-data";

export type ReviewItem = { organId: OrganId; structureId: string; due: number };

export const structureReviewStorageKey = "anatomy-structure-review-v1";
const change = "anatomy-structure-review-changed";
let unsaved: string | null = null;

export function startOfReviewDay(now: Date, offset = 0) {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() + offset);
  return day.getTime();
}

export function parseReviews(raw: string | null): ReviewItem[] {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(value)) return [];
    const byStructure = new Map<string, ReviewItem>();
    for (const item of value) {
      if (!item || typeof item !== "object") continue;
      const { organId, structureId, due } = item as ReviewItem;
      if (typeof organId !== "string" || !Object.hasOwn(structureById, organId) || !structureById[organId].hotspots.some(({ id }) => id === structureId)
        || !Number.isSafeInteger(due) || due <= 0 || due > 8.64e15) continue;
      byStructure.set(`${organId}:${structureId}`, { organId, structureId, due });
    }
    return Array.from(byStructure.values()).sort((one, other) => one.due - other.due);
  } catch {
    return [];
  }
}

export function updateReviews(items: ReviewItem[], organId: OrganId, structureId: string, correct: boolean, review: boolean, now: Date) {
  const existing = items.find((item) => item.organId === organId && item.structureId === structureId);
  if (review && existing && existing.due > startOfReviewDay(now)) return items;
  if ((correct && (!review || !existing)) || (!correct && !review && existing)) return items;
  const remaining = items.filter((item) => item !== existing);
  if (correct) return remaining;
  return [...remaining, { organId, structureId, due: startOfReviewDay(now, 1) }];
}

function snapshot() {
  if (unsaved !== null) return unsaved;
  try { return localStorage.getItem(structureReviewStorageKey); }
  catch { return null; }
}

function subscribe(notify: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === structureReviewStorageKey || event.key === null) {
      unsaved = null;
      notify();
    }
  }
  window.addEventListener(change, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(change, notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStructureReviews() {
  return parseReviews(useSyncExternalStore(subscribe, snapshot, () => null));
}

export function recordStructureAnswer(organId: OrganId, structureId: string, correct: boolean, review: boolean) {
  const before = parseReviews(snapshot());
  const after = updateReviews(before, organId, structureId, correct, review, new Date());
  if (before === after) return;
  const raw = JSON.stringify(after);
  try {
    localStorage.setItem(structureReviewStorageKey, raw);
    unsaved = null;
  } catch {
    unsaved = raw;
  }
  window.dispatchEvent(new Event(change));
}

function subscribeToReviewDay(notify: () => void) {
  let timer: number;
  const refresh = () => {
    window.clearTimeout(timer);
    notify();
    const now = new Date();
    timer = window.setTimeout(refresh, startOfReviewDay(now, 1) - now.getTime() + 50);
  };
  refresh();
  document.addEventListener("visibilitychange", refresh);
  return () => {
    document.removeEventListener("visibilitychange", refresh);
    window.clearTimeout(timer);
  };
}

export function useReviewDay() {
  return useSyncExternalStore(subscribeToReviewDay, () => startOfReviewDay(new Date()), () => 0);
}
