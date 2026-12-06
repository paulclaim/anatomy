import assert from "node:assert/strict";
import test from "node:test";
import { organIds } from "../app/lib/anatomy-data.ts";
import {
  getChildCare,
  getChildCareUi,
  habitsNarration,
  wonderNarration,
} from "../app/i18n/child-care.ts";
import {
  prefersIllustratedView,
  subscribeToViewPreference,
} from "../app/lib/illustrated-view.ts";

function withMockEnvironment({ connection, matchTouch = false }, run) {
  const navDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const winDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");

  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { connection },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      matchMedia: () => ({
        matches: matchTouch,
        addEventListener() {},
        removeEventListener() {},
      }),
    },
  });

  try {
    return run();
  } finally {
    if (navDescriptor) Object.defineProperty(globalThis, "navigator", navDescriptor);
    else delete globalThis.navigator;
    if (winDescriptor) Object.defineProperty(globalThis, "window", winDescriptor);
    else delete globalThis.window;
  }
}

test("child care entries cover all 18 organs in zh and en with non-empty gentle content", () => {
  assert.equal(organIds.length, 18);
  const alarmingTerms = /癌|肿瘤|绝症|死亡|cancer|tumor|fatal/i;

  for (const locale of ["zh", "en"]) {
    const seenQuestions = new Set();
    for (const id of organIds) {
      const care = getChildCare(locale, id);
      assert.ok(care.wonderQ.trim().length > 8, `${locale}:${id}:wonderQ`);
      assert.ok(care.wonderA.trim().length > 15, `${locale}:${id}:wonderA`);
      assert.equal(care.habits.length, 3, `${locale}:${id}:habitsCount`);
      for (const habit of care.habits) {
        assert.ok(habit.trim().length > 8, `${locale}:${id}:habit`);
        assert.equal(alarmingTerms.test(habit), false, `${locale}:${id}:gentleHabit`);
      }
      assert.equal(alarmingTerms.test(care.wonderQ), false, `${locale}:${id}:gentleQ`);
      assert.equal(alarmingTerms.test(care.wonderA), false, `${locale}:${id}:gentleA`);
      seenQuestions.add(care.wonderQ);
    }
    assert.equal(seenQuestions.size, organIds.length, `${locale}:uniqueQuestions`);
  }
});

test("child care ui and non-zh/en locales fall back cleanly to English", () => {
  const zhUi = getChildCareUi("zh");
  assert.equal(zhUi.lang, "zh");
  assert.equal(zhUi.speechLang, "zh-CN");
  assert.ok(zhUi.wonderTitle.trim() && zhUi.careTitle.trim() && zhUi.readWonderLabel.trim() && zhUi.readHabitsLabel.trim());

  for (const locale of ["en", "ja", "ar", "fr"]) {
    const ui = getChildCareUi(locale);
    assert.equal(ui.lang, "en", locale);
    assert.equal(ui.speechLang, "en-US", locale);
    assert.ok(ui.wonderTitle.trim() && ui.careTitle.trim() && ui.readWonderLabel.trim() && ui.readHabitsLabel.trim());
    for (const id of organIds) {
      assert.deepEqual(getChildCare(locale, id), getChildCare("en", id), `${locale}:${id}`);
    }
  }
});

test("wonderNarration and habitsNarration return valid Narration payloads with matching speechLang", () => {
  for (const [locale, organName, expectedLang] of [
    ["zh", "心脏", "zh-CN"],
    ["en", "Heart", "en-US"],
    ["ja", "Heart", "en-US"],
  ]) {
    const care = getChildCare(locale, "heart");
    const wonder = wonderNarration(locale, organName, care);
    assert.ok(wonder.id.trim());
    assert.equal(wonder.kind, "lesson");
    assert.equal(wonder.lang, expectedLang);
    assert.ok(wonder.title.includes(organName));
    assert.ok(wonder.text.includes(care.wonderQ) && wonder.text.includes(care.wonderA));

    const habits = habitsNarration(locale, organName, care);
    assert.ok(habits.id.trim());
    assert.equal(habits.kind, "lesson");
    assert.equal(habits.lang, expectedLang);
    assert.ok(habits.title.includes(organName));
    for (const habit of care.habits) {
      assert.ok(habits.text.includes(habit));
    }
  }
});

test("illustrated-view defaults to 3D on touchscreens and enables 2D only when saveData is true", () => {
  assert.equal(
    withMockEnvironment({ connection: undefined, matchTouch: true }, () => prefersIllustratedView()),
    false,
  );
  assert.equal(
    withMockEnvironment({ connection: { saveData: false }, matchTouch: true }, () => prefersIllustratedView()),
    false,
  );
  assert.equal(
    withMockEnvironment({ connection: { saveData: true }, matchTouch: false }, () => prefersIllustratedView()),
    true,
  );

  const listeners = new Set();
  const unsubscribe = withMockEnvironment(
    {
      connection: {
        saveData: false,
        addEventListener(type, listener) {
          if (type === "change") listeners.add(listener);
        },
        removeEventListener(type, listener) {
          if (type === "change") listeners.delete(listener);
        },
      },
      matchTouch: true,
    },
    () => {
      const cleanup = subscribeToViewPreference(() => {});
      assert.equal(listeners.size, 1);
      cleanup();
      assert.equal(listeners.size, 0);
      return true;
    },
  );
  assert.equal(unsubscribe, true);
});
