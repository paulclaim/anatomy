"use client";

import { useSyncExternalStore } from "react";
import type { OrganId } from "./anatomy-data";
import { bodyMapPoints, startBodyMapQuiz, type BodyMapQuiz } from "./body-map-quiz";

export type BodyMapSide = "front" | "back";
type Attempt = { quiz: BodyMapQuiz; side: BodyMapSide };
export type BodyMapPractice = {
  view: "browse" | "active" | "result";
  active: Attempt | null;
  result: Attempt | null;
};

const emptyPractice: BodyMapPractice = { view: "browse", active: null, result: null };
export const bodyMapStorageKey = "anatomy-body-map-v1";
const changeEvent = "anatomy-body-map-changed";
let unsaved: string | null = null;

function isMapOrgan(value: unknown): value is OrganId {
  return typeof value === "string" && Object.hasOwn(bodyMapPoints, value);
}

function isOrganList(value: unknown): value is OrganId[] {
  return Array.isArray(value) && value.every(isMapOrgan) && new Set(value).size === value.length;
}

function parseAttempt(value: unknown, finished: boolean): Attempt | null {
  if (!value || typeof value !== "object" || !("side" in value) || !("quiz" in value)) return null;
  const { side, quiz } = value;
  if ((side !== "front" && side !== "back") || !quiz || typeof quiz !== "object") return null;
  const { questions, index, picked, missed } = quiz as Partial<BodyMapQuiz>;
  if (!isOrganList(questions) || !questions.length || !isOrganList(missed)
    || typeof index !== "number" || !Number.isInteger(index) || index < 0
    || (picked !== null && !isMapOrgan(picked))) return null;
  if (finished ? index !== questions.length || picked !== null : index >= questions.length) return null;

  const reached = questions.slice(0, index + Number(picked !== null));
  if (missed.some((id) => !reached.includes(id))) return null;
  if (picked !== null && picked !== questions[index] && !missed.includes(questions[index])) return null;
  return { side, quiz: { questions, index, picked, missed } };
}

export function parseBodyMapPractice(raw: string | null): BodyMapPractice {
  try {
    const saved = JSON.parse(raw ?? "null");
    if (!saved || typeof saved !== "object") return emptyPractice;
    const active = parseAttempt(saved.active, false);
    const result = parseAttempt(saved.result, true);
    const { view } = saved;
    return { active, result, view: (view === "active" && active) || (view === "result" && result) ? view : "browse" };
  } catch {
    return emptyPractice;
  }
}

export function openBodyMapQuiz(practice: BodyMapPractice, questions?: readonly OrganId[]): BodyMapPractice {
  return { ...practice, view: "active", active: practice.active ?? { quiz: startBodyMapQuiz(questions), side: "front" } };
}

export function updateBodyMapQuiz(practice: BodyMapPractice, change: (quiz: BodyMapQuiz) => BodyMapQuiz): BodyMapPractice {
  if (practice.view !== "active" || !practice.active) return practice;
  const quiz = change(practice.active.quiz);
  if (quiz === practice.active.quiz) return practice;
  const attempt = { ...practice.active, quiz };
  if (quiz.index === quiz.questions.length) return { view: "result", active: null, result: attempt };
  return { ...practice, active: attempt };
}

function snapshot() {
  if (unsaved !== null) return unsaved;
  try { return localStorage.getItem(bodyMapStorageKey); }
  catch { return null; }
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === bodyMapStorageKey || event.key === null) {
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

export function useBodyMapPractice() {
  return parseBodyMapPractice(useSyncExternalStore(subscribe, snapshot, () => null));
}

export function loadBodyMapPractice() {
  return parseBodyMapPractice(snapshot());
}

export function saveBodyMapPractice(change: (practice: BodyMapPractice) => BodyMapPractice) {
  const current = parseBodyMapPractice(snapshot());
  const updated = change(current);
  if (updated === current) return;
  const raw = JSON.stringify(updated);
  try {
    localStorage.setItem(bodyMapStorageKey, raw);
    unsaved = null;
  } catch {
    unsaved = raw;
  }
  window.dispatchEvent(new Event(changeEvent));
}
