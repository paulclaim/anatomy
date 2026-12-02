"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getPathway, isPathwayId, pathwayIds, type PathwayId } from "../i18n/pathways";
import type { OrganId } from "./anatomy-data";
import { loadBodyMapPractice, type BodyMapPractice } from "./body-map-progress";
import { bodyMapPoints } from "./body-map-quiz";
import { loadPathwayProgress, pathwayQuizResult, type PathwayProgress } from "./pathway-progress";
import { startOfReviewDay, type ReviewItem } from "./structure-review";

export type PracticeReviewTarget = { kind: "map"; id: OrganId } | { kind: "pathway"; id: PathwayId };
export type PracticeReviewItem = PracticeReviewTarget & { due: number };
export type DailyReviewItem = (ReviewItem & { kind: "structure" }) | PracticeReviewItem;

export const practiceReviewStorageKey = "anatomy-practice-review-v1";
const change = "anatomy-practice-review-changed";
let unsaved: string | null = null;

export function parsePracticeReviews(raw: string | null): PracticeReviewItem[] {
  try {
    const saved: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(saved)) return [];
    const items = new Map<string, PracticeReviewItem>();
    for (const record of saved) {
      if (!record || typeof record !== "object") continue;
      const { kind, id, due } = record as { kind?: unknown; id?: unknown; due?: unknown };
      if (typeof due !== "number" || !Number.isSafeInteger(due) || due <= 0 || due > 8.64e15) continue;
      if (kind === "map" && typeof id === "string" && Object.hasOwn(bodyMapPoints, id)) {
        items.set(`${kind}:${id}`, { kind, id: id as OrganId, due });
      } else if (kind === "pathway" && isPathwayId(id)) {
        items.set(`${kind}:${id}`, { kind, id, due });
      }
    }
    return Array.from(items.values());
  } catch {
    return [];
  }
}

export function updatePracticeReviews(items: PracticeReviewItem[], target: PracticeReviewTarget, correct: boolean, reviewing: boolean, now: Date) {
  const existing = items.find((item) => item.kind === target.kind && item.id === target.id);
  if (reviewing && existing && existing.due > startOfReviewDay(now)) return items;
  if ((correct && (!reviewing || !existing)) || (!correct && !reviewing && existing)) return items;
  const remaining = items.filter((item) => item !== existing);
  return correct ? remaining : [...remaining, { ...target, due: startOfReviewDay(now, 1) }];
}

export function pickDailyReviews(items: DailyReviewItem[], today: number) {
  const due = items.filter((item) => item.due <= today).sort((a, b) => a.due - b.due);
  const groups = (["structure", "map", "pathway"] as const).map((kind) => due.filter((item) => item.kind === kind));
  const batch: DailyReviewItem[] = [];
  for (let round = 0; batch.length < 5; round++) {
    const available = groups.flatMap((group) => group[round] ? [group[round]] : []).sort((a, b) => a.due - b.due);
    if (!available.length) break;
    batch.push(...available.slice(0, 5 - batch.length));
  }
  return batch;
}

function snapshot() {
  if (unsaved !== null) return unsaved;
  try { return localStorage.getItem(practiceReviewStorageKey); }
  catch { return null; }
}

function save(items: PracticeReviewItem[]) {
  const raw = JSON.stringify(items);
  try {
    localStorage.setItem(practiceReviewStorageKey, raw);
    unsaved = null;
  } catch {
    unsaved = raw;
  }
  window.dispatchEvent(new Event(change));
}

export function findPriorPracticeMistakes({ active, result }: BodyMapPractice, loadPathway: (id: PathwayId) => PathwayProgress | null, now: Date) {
  const due = startOfReviewDay(now);
  const missed = new Set([...(active?.quiz.missed ?? []), ...(result?.quiz.missed ?? [])]);
  const items: PracticeReviewItem[] = Array.from(missed, (id) => ({ kind: "map", id, due }));
  for (const id of pathwayIds) {
    const progress = loadPathway(id);
    if (progress && pathwayQuizResult(getPathway(id, "en").order, progress.answers) === false) {
      items.push({ kind: "pathway", id, due });
    }
  }
  return items;
}

function initialize() {
  const existing = snapshot();
  if (existing !== null) return parsePracticeReviews(existing);
  const items = findPriorPracticeMistakes(loadBodyMapPractice(), loadPathwayProgress, new Date());
  save(items);
  return items;
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === practiceReviewStorageKey || event.key === null) {
      unsaved = null;
      notify();
    }
  };
  window.addEventListener(change, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(change, notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePracticeReviews() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  useEffect(() => {
    if (raw === null) initialize();
  }, [raw]);
  return parsePracticeReviews(raw);
}

export function recordPracticeAnswer(target: PracticeReviewTarget, correct: boolean, reviewing: boolean) {
  if (correct && !reviewing) return;
  const before = initialize();
  const after = updatePracticeReviews(before, target, correct, reviewing, new Date());
  if (after !== before) save(after);
}
