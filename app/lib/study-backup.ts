import { pathwayIds, type PathwayId } from "../i18n/pathways";
import { organIds } from "./anatomy-data";
import { bodyMapStorageKey, parseBodyMapPractice, type BodyMapPractice } from "./body-map-progress";
import { learnerStorageKey, parseLearner, type Learner } from "./learner";
import { notesStorageKey, readNotes, type Notes } from "./notes";
import { parsePathwayProgress, pathwayProgressKey, type PathwayProgress } from "./pathway-progress";
import { findPriorPracticeMistakes, parsePracticeReviews, practiceReviewStorageKey } from "./practice-review";
import { parseReviews, structureReviewStorageKey } from "./structure-review";
import { initialLessonProgress, lessonProgressKey, parseLessonProgress, recentLessonKey } from "./study-state";

const format = "anatomy-atelier-learning";
const version = 1;
export const maxStudyBackupBytes = 1024 * 1024;

type Records = Record<string, unknown>;
type ReadStorage = Pick<Storage, "getItem">;
type WriteStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Merge<T> = { value: T; conflicts: number };
type Entry = {
  key: string;
  read: (raw: string | null) => unknown;
  write: (value: unknown) => string;
  merge: (current: unknown, incoming: unknown) => Merge<unknown>;
};

function isRecord(value: unknown): value is Records {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function equalData(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => equalData(item, right[index]));
  }
  if (!isRecord(left) || !isRecord(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => Object.hasOwn(right, key) && equalData(left[key], right[key]));
}

function keepSaved<T>(current: T, incoming: T): Merge<T> {
  return { value: current, conflicts: Number(!equalData(current, incoming)) };
}

function entry<T>(key: string, read: (raw: string) => T | undefined, merge = keepSaved<T>, write: (value: T) => string = JSON.stringify): Entry {
  return {
    key,
    read: (raw) => raw === null ? undefined : read(raw),
    write: (value) => write(value as T),
    merge: (current, incoming) => current === undefined ? { value: incoming, conflicts: 0 } : merge(current as T, incoming as T),
  };
}

function mergeNotes(current: Notes, incoming: Notes): Merge<Notes> {
  return {
    value: { ...incoming, ...current },
    conflicts: organIds.filter((id) => current[id] !== undefined && incoming[id] !== undefined && current[id] !== incoming[id]).length,
  };
}

function mergeLearner(current: Learner, incoming: Learner): Merge<Learner> {
  return {
    value: { name: current.name || incoming.name, favorites: organIds.filter((id) => current.favorites.includes(id) || incoming.favorites.includes(id)) },
    conflicts: Number(Boolean(current.name && incoming.name && current.name !== incoming.name)),
  };
}

function mergeMap(current: BodyMapPractice, incoming: BodyMapPractice): Merge<BodyMapPractice> {
  return {
    value: { view: current.view, active: current.active ?? incoming.active, result: current.result ?? incoming.result },
    conflicts: (["active", "result"] as const).filter((key) => current[key] && incoming[key] && !equalData(current[key], incoming[key])).length,
  };
}

function mergePathway(current: PathwayProgress, incoming: PathwayProgress): Merge<PathwayProgress> {
  return {
    value: { ...current, completed: current.completed || incoming.completed },
    conflicts: Number(current.step !== incoming.step || !equalData(current.answers, incoming.answers)),
  };
}

function mergeReviews<T>(keyOf: (item: T) => string) {
  return (current: T[], incoming: T[]): Merge<T[]> => {
    const byKey = new Map(current.map((item) => [keyOf(item), item]));
    let conflicts = 0;
    for (const item of incoming) {
      const key = keyOf(item);
      const prior = byKey.get(key);
      if (prior === undefined) byKey.set(key, item);
      else if (!equalData(prior, item)) conflicts++;
    }
    return { value: Array.from(byKey.values()), conflicts };
  };
}

const entries = [
  entry(notesStorageKey, readNotes, mergeNotes),
  entry(learnerStorageKey, parseLearner, mergeLearner),
  entry(recentLessonKey, (raw) => organIds.find((id) => id === raw), undefined, String),
  ...organIds.map((id) => entry(lessonProgressKey(id), (raw) => {
    const parsed = parseLessonProgress(raw);
    return equalData(parsed, initialLessonProgress) ? undefined : parsed;
  })),
  ...pathwayIds.map((id) => entry(pathwayProgressKey(id), (raw) => parsePathwayProgress(id, raw) ?? undefined, mergePathway)),
  entry(bodyMapStorageKey, parseBodyMapPractice, mergeMap),
  entry(structureReviewStorageKey, parseReviews, mergeReviews(({ organId, structureId }) => `${organId}:${structureId}`)),
  entry(practiceReviewStorageKey, parsePracticeReviews, mergeReviews(({ kind, id }) => `${kind}:${id}`)),
];
const entriesByKey = new Map(entries.map((item) => [item.key, item]));

function readSaved(storage: ReadStorage, now: Date) {
  const raw = new Map<string, string | null>();
  const records: Records = {};
  for (const item of entries) {
    const stored = storage.getItem(item.key);
    raw.set(item.key, stored);
    const value = item.read(stored);
    if (value !== undefined) records[item.key] = value;
  }
  if (!Object.hasOwn(records, practiceReviewStorageKey)) {
    const loadPathway = (id: PathwayId) => parsePathwayProgress(id, raw.get(pathwayProgressKey(id)) ?? null);
    const prior = findPriorPracticeMistakes(parseBodyMapPractice(raw.get(bodyMapStorageKey) ?? null), loadPathway, now);
    if (prior.length) records[practiceReviewStorageKey] = prior;
  }
  return { raw, records };
}

export function makeStudyBackup(storage: ReadStorage, now = new Date()) {
  return { format, version, createdAt: now.toISOString(), records: readSaved(storage, now).records };
}

function readBackup(text: string): Records | null {
  try {
    const file: unknown = JSON.parse(text);
    if (!isRecord(file) || file.format !== format || file.version !== version || !isRecord(file.records)) return null;
    for (const [key, value] of Object.entries(file.records)) {
      const item = entriesByKey.get(key);
      if (!item || !equalData(item.read(item.write(value)), value)) return null;
    }
    return file.records;
  } catch { return null; }
}

export type RestoreResult = { state: "ok"; changed: string[]; conflicts: number }
  | { state: "partial"; changed: string[] }
  | { state: "invalid" | "storage" };

export function restoreStudyBackup(text: string, storage: WriteStorage, now = new Date()): RestoreResult {
  const incoming = readBackup(text);
  if (incoming === null) return { state: "invalid" };

  const changes: Array<{ key: string; before: string | null; after: string }> = [];
  const written: typeof changes = [];
  let conflicts = 0;
  try {
    const saved = readSaved(storage, now);
    for (const item of entries) {
      if (!Object.hasOwn(incoming, item.key)) continue;
      const current = saved.records[item.key];
      const merged = item.merge(current, incoming[item.key]);
      conflicts += merged.conflicts;
      const before = saved.raw.get(item.key) ?? null;
      if (before === null || !equalData(current, merged.value)) {
        changes.push({ key: item.key, before, after: item.write(merged.value) });
      }
    }
    for (const change of changes) {
      storage.setItem(change.key, change.after);
      written.push(change);
    }
  } catch {
    const unrecovered: string[] = [];
    for (const { key, before } of written.reverse()) {
      try {
        if (before === null) storage.removeItem(key);
        else storage.setItem(key, before);
      } catch { unrecovered.push(key); }
    }
    return unrecovered.length ? { state: "partial", changed: unrecovered } : { state: "storage" };
  }
  return { state: "ok", changed: written.map(({ key }) => key), conflicts };
}
