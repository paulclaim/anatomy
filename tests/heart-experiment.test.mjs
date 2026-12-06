import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  formatHeartBpm,
  getHeartExperiment,
  heartActivityMetrics,
  heartFeedbackNarration,
  heartLevelNarration,
  heartQuestionNarration,
} from "../app/i18n/heart-experiment.ts";
import { HeartExperiment } from "../app/components/HeartExperiment.tsx";

test("heartActivityMetrics computes monotonic BPM, beat duration, and oxygen speed", () => {
  const rest = heartActivityMetrics("rest");
  const walk = heartActivityMetrics("walk");
  const run = heartActivityMetrics("run");

  assert.equal(rest.bpm, 65);
  assert.equal(walk.bpm, 92);
  assert.equal(run.bpm, 136);

  assert.ok(rest.bpm < walk.bpm && walk.bpm < run.bpm);
  assert.ok(rest.beatDurationMs > walk.beatDurationMs && walk.beatDurationMs > run.beatDurationMs);
  assert.ok(rest.oxygenSpeed < walk.oxygenSpeed && walk.oxygenSpeed < run.oxygenSpeed);

  for (const metrics of [rest, walk, run]) {
    assert.equal(metrics.beatDurationMs, Math.round(60000 / metrics.bpm));
    assert.ok(Number.isFinite(metrics.oxygenSpeed) && metrics.oxygenSpeed > 0);
  }
});

test("getHeartExperiment supports zh and en and falls back to English for other locales", () => {
  const zh = getHeartExperiment("zh");
  const en = getHeartExperiment("en");
  const ja = getHeartExperiment("ja");
  const fr = getHeartExperiment("fr");

  assert.equal(zh.lang, "zh");
  assert.equal(zh.speechLang, "zh-CN");
  assert.equal(zh.stops.length, 3);
  assert.match(zh.sourceUrl, /^https:\/\/www\.nhlbi\.nih\.gov\//);

  assert.equal(en.lang, "en");
  assert.equal(en.speechLang, "en-US");
  assert.equal(en.stops.length, 3);
  assert.match(en.sourceUrl, /^https:\/\/www\.nhlbi\.nih\.gov\//);

  assert.deepEqual(ja, en);
  assert.deepEqual(fr, en);
});

test("heart narration builders preserve speechLang and localized content", () => {
  for (const locale of ["zh", "en", "ja"]) {
    const copy = getHeartExperiment(locale);
    const expectedLang = locale === "zh" ? "zh-CN" : "en-US";

    const question = heartQuestionNarration(copy);
    assert.equal(question.kind, "quiz");
    assert.equal(question.lang, expectedLang);
    assert.ok(question.text.includes(copy.question));
    assert.ok(question.text.includes(copy.startHint));

    for (const prediction of ["faster", "slower"]) {
      const feedback = heartFeedbackNarration(copy, prediction);
      assert.equal(feedback.kind, "feedback");
      assert.equal(feedback.lang, expectedLang);
      assert.equal(feedback.title, copy.feedback[prediction]);
      assert.ok(feedback.text.includes(copy.feedback[prediction]));
      assert.ok(feedback.text.includes(copy.explanation));
    }

    for (const level of ["rest", "walk", "run"]) {
      const levelNarration = heartLevelNarration(copy, level);
      const { bpm } = heartActivityMetrics(level);
      assert.equal(levelNarration.kind, "lesson");
      assert.equal(levelNarration.lang, expectedLang);
      assert.ok(levelNarration.text.includes(copy.levels[level].label));
      assert.ok(levelNarration.text.includes(formatHeartBpm(copy, bpm)));
      assert.ok(levelNarration.text.includes(copy.levels[level].detail));
    }
  }
});

test("HeartExperiment renders accessible initial markup without pulsing sound before interaction", () => {
  let pulseCalls = 0;
  const copy = getHeartExperiment("zh");
  const html = renderToStaticMarkup(
    React.createElement(HeartExperiment, {
      copy,
      onBack() {},
      onPrepare() {},
      onAutoRead() {},
      onPulseSound() {
        pulseCalls += 1;
      },
    }),
  );

  assert.equal(pulseCalls, 0);
  assert.match(html, /class="[^"]*\bheart-experiment\b/);
  assert.match(html, /class="heart-lab"/);
  assert.match(html, /class="heart-stage"/);
  assert.match(html, /--beat-ms:923ms/);
  assert.match(html, /--oxygen-ms:3600ms/);
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /每分钟跳动 65 次/);
  assert.match(html, /安静睡觉/);
  assert.match(html, /开心散步/);
  assert.match(html, /踢球奔跑/);
  assert.match(html, /心跳节拍声：开/);
});
