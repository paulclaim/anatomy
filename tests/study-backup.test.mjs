import assert from "node:assert/strict";
import test from "node:test";
import { makeStudyBackup, restoreStudyBackup } from "../app/lib/study-backup.ts";

function browserStorage(records = {}, failKey) {
  const data = new Map(Object.entries(records));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      if (key === failKey) throw new Error("QuotaExceededError");
      data.set(key, value);
    },
    removeItem: (key) => data.delete(key),
  };
}

const date = new Date(2026, 11, 2, 12);
const due = new Date(2026, 11, 2).getTime();
const sourceData = {
  "anatomy-organ-notes-v1": JSON.stringify({ heart: "From the other device", brain: "Follow the signal" }),
  "anatomy-learner-v1": JSON.stringify({ name: "Sam", favorites: ["lungs"] }),
  "anatomy-recent-lesson-v1": "brain",
  "anatomy-lesson-v1:brain": JSON.stringify({ step: 3, question: 2, picked: null, score: 2 }),
  "anatomy-pathway-v1:digestion": JSON.stringify({ step: 2, answers: [0, 1, 2, 3], completed: true }),
  "anatomy-body-map-v1": JSON.stringify({ view: "active", active: {
    side: "front", quiz: { questions: ["heart", "lungs"], index: 1, picked: null, missed: [] },
  }, result: null }),
  "anatomy-structure-review-v1": JSON.stringify([{ organId: "heart", structureId: "aorta", due }]),
  "anatomy-practice-review-v1": JSON.stringify([{ kind: "pathway", id: "senses", due }]),
};

test("learning backups restore supported records and leave unrelated settings out", () => {
  const source = browserStorage({ ...sourceData, "unrelated-preference": "existing" });
  const empty = browserStorage();
  const backup = makeStudyBackup(source, date);
  assert.equal(Object.hasOwn(backup.records, "unrelated-preference"), false);
  const result = restoreStudyBackup(JSON.stringify(backup), empty, date);
  assert.equal(result.state, "ok");
  assert.equal(result.conflicts, 0);
  assert.equal(result.changed.length, Object.keys(sourceData).length);
  assert.deepEqual(makeStudyBackup(empty, date), backup);
  assert.deepEqual(restoreStudyBackup(JSON.stringify(backup), empty, date), { state: "ok", changed: [], conflicts: 0 });
});

test("import combines independent records and preserves existing notes and active quiz answers", () => {
  const local = browserStorage({
    "anatomy-organ-notes-v1": JSON.stringify({ heart: "Keep the local notes", skin: "Keep this one too" }),
    "anatomy-learner-v1": JSON.stringify({ name: "Alex", favorites: ["heart"] }),
    "anatomy-pathway-v1:digestion": JSON.stringify({ step: 1, answers: [0], completed: false }),
    "anatomy-practice-review-v1": JSON.stringify([{ kind: "map", id: "kidneys", due }]),
  });
  const result = restoreStudyBackup(JSON.stringify(makeStudyBackup(browserStorage(sourceData), date)), local, date);
  assert.equal(result.state, "ok");
  assert.equal(result.conflicts, 3);
  const records = makeStudyBackup(local, date).records;
  assert.deepEqual(records["anatomy-organ-notes-v1"], { heart: "Keep the local notes", skin: "Keep this one too", brain: "Follow the signal" });
  assert.deepEqual(records["anatomy-learner-v1"], { name: "Alex", favorites: ["heart", "lungs"] });
  assert.deepEqual(records["anatomy-pathway-v1:digestion"], { step: 1, answers: [0], completed: true });
  assert.deepEqual(records["anatomy-practice-review-v1"], [{ kind: "map", id: "kidneys", due }, { kind: "pathway", id: "senses", due }]);
});

test("old quiz mistakes appear in backups without reviving previously cleared review records", () => {
  const records = {
    "anatomy-body-map-v1": JSON.stringify({ view: "result", active: null, result: {
      side: "back", quiz: { questions: ["kidneys"], index: 1, picked: null, missed: ["kidneys"] },
    } }),
    "anatomy-pathway-v1:digestion": JSON.stringify({ step: 2, answers: [3, 2, 1, 0], completed: false }),
  };
  const legacy = browserStorage(records);
  const complete = browserStorage({ ...records, "anatomy-practice-review-v1": "[]" });
  assert.deepEqual(makeStudyBackup(legacy, date).records["anatomy-practice-review-v1"], [
    { kind: "map", id: "kidneys", due }, { kind: "pathway", id: "digestion", due },
  ]);
  assert.deepEqual(makeStudyBackup(complete, date).records["anatomy-practice-review-v1"], []);
  restoreStudyBackup(JSON.stringify(makeStudyBackup(complete, date)), legacy, date);
  assert.equal(JSON.parse(legacy.getItem("anatomy-practice-review-v1")).length, 2);
});

test("invalid backups perform no writes and storage failures restore records already changed", () => {
  const backup = makeStudyBackup(browserStorage(sourceData), date);
  const original = { "anatomy-organ-notes-v1": JSON.stringify({ skin: "Local note" }) };
  const local = browserStorage(original, "anatomy-recent-lesson-v1");
  const before = makeStudyBackup(local, date);

  for (const corrupted of ["{", JSON.stringify({ ...backup, version: 2 }), JSON.stringify({
    ...backup, records: { ...backup.records, "unrelated-preference": "foreign" },
  }), JSON.stringify({
    ...backup, records: { ...backup.records, "anatomy-learner-v1": { name: "Sam", favorites: ["unknown-organ"] } },
  }), JSON.stringify({
    ...backup, records: { ...backup.records, "anatomy-organ-notes-v1": { heart: "   " } },
  }), JSON.stringify({
    ...backup, records: { ...backup.records, "anatomy-organ-notes-v1": { heart: "a".repeat(10001) } },
  })]) {
    assert.deepEqual(restoreStudyBackup(corrupted, local, date), { state: "invalid" });
    assert.deepEqual(makeStudyBackup(local, date), before);
  }

  assert.deepEqual(restoreStudyBackup(JSON.stringify(backup), local, date), { state: "storage" });
  assert.deepEqual(makeStudyBackup(local, date), before);
  assert.equal(local.getItem("anatomy-organ-notes-v1"), original["anatomy-organ-notes-v1"]);
  assert.equal(local.getItem("anatomy-learner-v1"), null);
});

test("zero lesson progress merges without conflict and failed rollbacks report partial keys", () => {
  const backup = makeStudyBackup(browserStorage(sourceData), date);
  const zeroLesson = browserStorage({
    "anatomy-lesson-v1:brain": JSON.stringify({ step: 0, question: 0, picked: null, score: 0 }),
  });
  const merged = restoreStudyBackup(JSON.stringify(backup), zeroLesson, date);
  assert.equal(merged.state, "ok");
  assert.equal(merged.conflicts, 0);
  assert.equal(zeroLesson.getItem("anatomy-lesson-v1:brain"), sourceData["anatomy-lesson-v1:brain"]);

  const data = new Map();
  const brokenRollback = {
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      if (key === "anatomy-recent-lesson-v1") throw new Error("QuotaExceededError");
      data.set(key, value);
    },
    removeItem(key) {
      if (key === "anatomy-organ-notes-v1") throw new Error("SecurityError");
      data.delete(key);
    },
  };
  assert.deepEqual(restoreStudyBackup(JSON.stringify(backup), brokenRollback, date), {
    state: "partial",
    changed: ["anatomy-organ-notes-v1"],
  });
  assert.equal(data.get("anatomy-organ-notes-v1"), sourceData["anatomy-organ-notes-v1"]);
  assert.equal(data.has("anatomy-learner-v1"), false);
});
