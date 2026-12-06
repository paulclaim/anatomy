import assert from "node:assert/strict";
import test from "node:test";
import { locales } from "../app/i18n/config.ts";
import { getDictionary } from "../app/i18n/dictionaries.ts";
import { buildOrgans } from "../app/i18n/merge.ts";
import { getEarExperiment } from "../app/i18n/ear-experiment.ts";
import {
  bodyMapFeedbackNarration,
  bodyMapOrganNarration,
  bodyMapQuizNarration,
  getBodyMapCopy,
} from "../app/i18n/body-map.ts";
import { getFunctionFlow } from "../app/i18n/function-flow.ts";
import { getElbowCopy } from "../app/i18n/elbow-motion.ts";
import { getLungAtlasCopy } from "../app/i18n/lung-atlas.ts";
import { elbowStructures } from "../app/lib/elbow-motion.ts";
import { lungAtlasDiagrams, lungAtlasLayers } from "../app/lib/lung-atlas.ts";
import { pitchToFrequency, playEarTone, playHeartbeatPulse } from "../app/lib/sound-effects.ts";
import { functionStepNarration } from "../app/components/FunctionAnimation.tsx";
import { elbowStructureNarration } from "../app/components/ElbowMotion.tsx";
import { lungStructureNarration } from "../app/components/LungAtlas.tsx";

test("pitchToFrequency clamps out-of-range values and rises monotonically", () => {
  assert.equal(pitchToFrequency(-25), pitchToFrequency(0));
  assert.equal(pitchToFrequency(150), pitchToFrequency(100));
  assert.equal(pitchToFrequency(Number.NaN), pitchToFrequency(0));
  assert.ok(pitchToFrequency(0) >= 100 && pitchToFrequency(0) <= 220);
  assert.ok(pitchToFrequency(100) >= 700 && pitchToFrequency(100) <= 1200);

  let previous = -Infinity;
  for (let pitch = 0; pitch <= 100; pitch += 5) {
    const frequency = pitchToFrequency(pitch);
    assert.ok(Number.isFinite(frequency) && frequency > previous, `pitch=${pitch}`);
    previous = frequency;
  }
});

test("playEarTone and playHeartbeatPulse return false safely when AudioContext is absent", () => {
  assert.equal(typeof globalThis.AudioContext, "undefined");
  assert.equal(playEarTone(50, 70), false);
  assert.equal(playHeartbeatPulse(), false);
  assert.equal(playHeartbeatPulse(120), false);
});

test("Web Audio helpers reuse AudioContext, resume suspended context, throttle ear tones, and schedule dual heartbeat pulses", async () => {
  const oscillators = [];
  let constructions = 0;
  let resumeCalls = 0;
  let contextState = "suspended";

  class MockAudioContext {
    constructor() {
      constructions += 1;
      contextState = "suspended";
      this.currentTime = 1.5;
      this.destination = { kind: "destination" };
    }
    get state() {
      return contextState;
    }
    resume() {
      resumeCalls += 1;
      contextState = "running";
      return Promise.resolve();
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect() {},
      };
    }
    createOscillator() {
      const osc = {
        type: "sine",
        starts: [],
        stops: [],
        frequencies: [],
        onended: null,
        frequency: {
          setValueAtTime(value, time) {
            osc.frequencies.push({ value, time });
          },
        },
        connect() {},
        disconnect() {},
        start(time) {
          osc.starts.push(time);
        },
        stop(time) {
          osc.stops.push(time);
        },
      };
      oscillators.push(osc);
      return osc;
    }
  }

  const original = globalThis.AudioContext;
  globalThis.AudioContext = MockAudioContext;

  try {
    assert.equal(playEarTone(50, 80), true);
    assert.equal(constructions, 1);
    assert.equal(resumeCalls, 1);
    assert.equal(oscillators.length, 2);
    assert.ok(Math.abs(oscillators[0].frequencies[0].value - pitchToFrequency(50)) < 1e-6);
    assert.ok(Math.abs(oscillators[1].frequencies[0].value - pitchToFrequency(50) * 2) < 1e-6);

    // Immediate second call within 70ms throttle window should be skipped cleanly.
    assert.equal(playEarTone(90, 80), false);
    assert.equal(oscillators.length, 2);

    // Heartbeat schedules two short low-frequency pulses (~58Hz and ~72Hz, ~120ms apart at 72 bpm).
    assert.equal(playHeartbeatPulse(72), true);
    assert.equal(constructions, 1);
    assert.equal(oscillators.length, 4);
    const pulse1 = oscillators[2];
    const pulse2 = oscillators[3];
    assert.equal(pulse1.frequencies[0].value, 58);
    assert.equal(pulse2.frequencies[0].value, 72);
    assert.ok(Math.abs((pulse2.starts[0] - pulse1.starts[0]) - 0.12) < 1e-6);
  } finally {
    contextState = "closed";
    if (original === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = original;
  }
});

test("ear experiment copy provides non-empty sound toggle and tone preview labels", () => {
  for (const locale of ["zh", "en", "ja"]) {
    const copy = getEarExperiment(locale);
    assert.ok(copy.soundOn.trim().length > 0, locale);
    assert.ok(copy.soundOff.trim().length > 0, locale);
    assert.ok(copy.previewTone.trim().length > 0, locale);
    assert.notEqual(copy.soundOn, copy.soundOff, locale);
  }
});

test("body map narration helpers prefer childDescription when childrenMode is on and supply quiz/feedback lang tags", async () => {
  for (const { code, intl } of locales) {
    const expectedLang = intl.replace("_", "-");
    const { ui, organs: content } = await getDictionary(code);
    const heart = buildOrgans(content).find(({ id }) => id === "heart");
    assert.ok(heart);

    const copy = getBodyMapCopy(code);
    assert.equal(copy.speechLang, expectedLang, code);
    assert.ok(copy.speakPrompt.includes("{organ}"), code);

    const standardAudio = bodyMapOrganNarration(heart, code, false);
    assert.equal(standardAudio.lang, expectedLang);
    assert.ok(standardAudio.text.includes(heart.name));
    assert.ok(standardAudio.text.includes(heart.description));

    const childAudio = bodyMapOrganNarration(heart, code, true);
    assert.equal(childAudio.lang, expectedLang);
    if (heart.childDescription) {
      assert.ok(childAudio.text.includes(heart.childDescription), code);
    } else {
      assert.ok(childAudio.text.includes(heart.description), code);
    }

    const quizAudio = bodyMapQuizNarration(heart, code);
    assert.equal(quizAudio.lang, expectedLang);
    assert.ok(quizAudio.text.includes(heart.name));
    if (code === "zh") {
      assert.equal(quizAudio.text, `请在人体地图上指出：${heart.name}`);
    }

    const okAudio = bodyMapFeedbackNarration(heart, code, ui, true, false);
    const retryAudio = bodyMapFeedbackNarration(heart, code, ui, false, false);
    const revealAudio = bodyMapFeedbackNarration(heart, code, ui, false, true);
    assert.equal(okAudio.lang, expectedLang);
    assert.equal(retryAudio.lang, expectedLang);
    assert.equal(revealAudio.lang, expectedLang);
    assert.ok(okAudio.text.includes(ui.quiz.correct));
    assert.ok(retryAudio.text.includes(copy.tryAgain));
    assert.ok(revealAudio.text.includes(heart.name));
  }
});

test("functionStepNarration returns localized step text and BCP-47 lang across locales", async () => {
  for (const code of ["zh", "en", "ja", "ar"]) {
    const expectedLang = locales.find((entry) => entry.code === code).intl.replace("_", "-");
    const { organs: content } = await getDictionary(code);
    const lungs = buildOrgans(content).find(({ id }) => id === "lungs");
    const flow = getFunctionFlow(code, "lungs");

    for (let index = 0; index < flow.length; index += 1) {
      const item = functionStepNarration(lungs, code, index);
      assert.equal(item.lang, expectedLang, `${code}:${index}`);
      assert.equal(item.text, flow[index], `${code}:${index}`);
    }
    assert.equal(functionStepNarration(lungs, code, -1).text, flow[0]);
    assert.equal(functionStepNarration(lungs, code, 99).text, flow[flow.length - 1]);
  }
});

test("elbowStructureNarration and lungStructureNarration emit expected copy and zh-CN/en-US lang tags", () => {
  for (const locale of ["zh", "en", "ja"]) {
    const elbowCopy = getElbowCopy(locale);
    const expectedElbowLang = elbowCopy.lang === "zh" ? "zh-CN" : "en-US";
    for (const part of elbowStructures) {
      const [name, detail] = elbowCopy.structure[part];
      const item = elbowStructureNarration(locale, part);
      assert.equal(item.lang, expectedElbowLang);
      assert.equal(item.title, name);
      assert.ok(item.text.includes(name) && item.text.includes(detail));
    }

    const lungCopy = getLungAtlasCopy(locale);
    const expectedLungLang = lungCopy.lang === "zh" ? "zh-CN" : "en-US";
    for (const layer of lungAtlasLayers) {
      for (const { id } of lungAtlasDiagrams[layer].markers) {
        const [name, description] = lungCopy.notes[id];
        const item = lungStructureNarration(locale, id);
        assert.equal(item.lang, expectedLungLang);
        assert.equal(item.title, name);
        assert.ok(item.text.includes(name) && item.text.includes(description));
      }
    }
  }
});
