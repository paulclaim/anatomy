import assert from "node:assert/strict";
import test from "node:test";
import { SpeechController } from "../app/lib/speech-controller.ts";
import { describeOrgan, describeStructure } from "../app/lib/narration.ts";
import { buildOrgans } from "../app/i18n/merge.ts";
import { locales } from "../app/i18n/config.ts";

const story = (id = "heart", text = "心脏。像一个小水泵。血液带来氧气。") => ({
  id, kind: "organ", title: id, text,
});

function setup({ voices = [{ lang: "zh-CN", localService: true }], saved = null, storageFails = false } = {}) {
  const events = new Map();
  const engine = {
    paused: false, utterances: [], current: null, cancellations: 0,
    getVoices: () => voices,
    addEventListener: (name, callback) => events.set(name, callback),
    removeEventListener: (name) => events.delete(name),
    speak(utterance) { this.current = utterance; this.utterances.push(utterance); },
    cancel() {
      this.cancellations += 1;
      const old = this.current;
      this.current = null;
      old?.onerror?.({ error: "canceled" });
    },
    pause() { this.paused = true; },
    resume() { this.paused = false; },
    finish() {
      const current = this.current;
      this.current = null;
      current?.onend?.({});
    },
  };
  let persisted = saved;
  const storage = {
    getItem() { if (storageFails) throw Error("blocked"); return persisted; },
    setItem(key, value) { if (storageFails) throw Error("blocked"); persisted = value; },
  };
  const player = new SpeechController("zh-CN");
  const disconnect = player.connect(engine, (text) => ({ text }), storage);
  return { engine, player, events, disconnect, getSaved: () => JSON.parse(persisted) };
}

test("connecting never autoplays; SSR snapshot stays unchanged", () => {
  const { player, engine } = setup();
  assert.equal(engine.utterances.length, 0);
  assert.equal(player.getSnapshot().supported, true);
  assert.equal(player.getServerSnapshot().supported, null);
});

test("all sentences are read exactly once in the selected language and rate", () => {
  const { player, engine } = setup();
  const content = story();
  player.autoRead(content);
  let guard = 0;
  while (engine.current && guard++ < 30) engine.finish();
  assert.equal(player.getSnapshot().status, "idle");
  assert.equal(engine.utterances.map((item) => item.text).join(""), content.text);
  assert.ok(engine.utterances.every((item) => item.lang === "zh-CN" && item.rate === 0.85));
});

test("rapid selection replaces audio and ignores late cancel/end events", () => {
  const { player, engine } = setup();
  player.autoRead(story("heart"));
  const old = engine.current;
  player.pause();
  player.autoRead(story("brain", "大脑。身体的指挥中心。"));
  assert.equal(engine.paused, false);
  const count = engine.utterances.length;
  old.onend({});
  old.onerror({ error: "interrupted" });
  assert.equal(engine.utterances.length, count);
  assert.equal(player.getSnapshot().current.id, "brain");
  assert.equal(player.getSnapshot().status, "speaking");
});

test("pause/resume retains progress; replay restarts the whole description", () => {
  const { player, engine } = setup();
  player.read(story());
  engine.finish();
  const sentence = engine.current;
  player.pause();
  assert.equal(engine.paused, true);
  assert.equal(player.getSnapshot().status, "paused");
  player.resume();
  assert.equal(engine.current, sentence);
  assert.equal(player.getSnapshot().status, "speaking");
  player.replay();
  assert.equal(engine.current.text, "心脏。");
});

test("rate change resumes from the latest boundary and stays silent while paused", () => {
  const { player, engine } = setup();
  player.read(story("heart", "This is a little pump. More words."));
  engine.current.onboundary({ charIndex: 10 });
  player.setRate(1.2);
  assert.equal(engine.current.text, "little pump. ");
  assert.equal(engine.current.rate, 1.2);
  player.pause();
  const count = engine.utterances.length;
  player.setRate(0.7);
  assert.equal(player.getSnapshot().status, "paused");
  assert.equal(engine.utterances.length, count);
  player.resume();
  assert.equal(engine.current.rate, 0.7);
  assert.equal(engine.current.text, "little pump. ");
});

test("disabling automatic reading stops audio but permits manual replay", () => {
  const { player, engine } = setup();
  player.autoRead(story());
  player.setAutomatic(false);
  const count = engine.utterances.length;
  player.autoRead(story("lungs", "肺。帮助呼吸。"));
  assert.equal(engine.utterances.length, count);
  assert.equal(player.getSnapshot().current.id, "lungs");
  assert.equal(player.getSnapshot().status, "idle");
  player.replay();
  assert.equal(engine.current.text, "肺。");
});

test("preferences persist and invalid or blocked storage does not break reading", () => {
  const first = setup();
  first.player.setRate(1.2);
  first.player.setChildrenMode(false);
  first.player.setAutomatic(false);
  assert.deepEqual(first.getSaved(), { automatic: false, childrenMode: false, rate: 1.2 });
  const second = setup({ saved: JSON.stringify(first.getSaved()) });
  assert.equal(second.player.getSnapshot().rate, 1.2);
  assert.equal(second.player.getSnapshot().childrenMode, false);
  const damaged = setup({ saved: '{"rate":999,"automatic":"yes"}' });
  assert.equal(damaged.player.getSnapshot().rate, 0.85);
  assert.equal(damaged.player.getSnapshot().automatic, true);
  const blocked = setup({ storageFails: true });
  assert.doesNotThrow(() => blocked.player.setRate(0.7));
  blocked.player.read(story());
  assert.equal(blocked.player.getSnapshot().status, "speaking");
});

test("unsupported APIs, missing language voices, and synthesis errors are recoverable", () => {
  const unsupported = new SpeechController("zh-CN");
  unsupported.connect(null, null);
  unsupported.read(story());
  assert.equal(unsupported.getSnapshot().problem, "unsupported");
  const missing = setup({ voices: [{ lang: "en-US", localService: true }] });
  missing.player.read(story());
  assert.equal(missing.player.getSnapshot().problem, "voice");
  assert.equal(missing.engine.utterances.length, 0);
  const { player, engine } = setup();
  player.read(story());
  engine.current.onerror({ error: "not-allowed" });
  assert.equal(player.getSnapshot().problem, "playback");
  player.replay();
  assert.equal(player.getSnapshot().problem, null);
  assert.equal(player.getSnapshot().status, "speaking");
});

test("late voice loading selects a matching local voice and teardown cancels speech", () => {
  const voices = [];
  const { player, engine, events, disconnect } = setup({ voices });
  voices.push({ lang: "zh-CN", localService: false, name: "remote" }, { lang: "zh-CN", localService: true, name: "local" });
  events.get("voiceschanged")();
  player.read(story());
  assert.equal(engine.current.voice.name, "local");
  const old = engine.current;
  disconnect();
  assert.equal(events.size, 0);
  old.onend({});
  assert.equal(player.getSnapshot().status, "idle");
  assert.equal(engine.current, null);
});

test("long text is chunked without losing characters", () => {
  const { player, engine } = setup();
  const text = "没有标点的长讲解".repeat(100);
  player.read(story("long", text));
  let guard = 0;
  while (engine.current && guard++ < 30) engine.finish();
  assert.equal(engine.utterances.map((item) => item.text).join(""), text);
  assert.ok(engine.utterances.every((item) => item.text.length <= 180));
});

test("Chinese and English children's explanations cover all 13 organs and 51 structures", async () => {
  for (const locale of ["zh", "en"]) {
    const { organs: content } = await import(`../app/i18n/organs/${locale}.ts`);
    const organs = buildOrgans(content);
    assert.equal(organs.length, 13);
    assert.equal(organs.reduce((total, organ) => total + organ.hotspots.length, 0), 51);
    for (const organ of organs) {
      assert.ok(organ.childDescription?.length > 30, `${locale}:${organ.id}`);
      assert.ok(describeOrgan(organ, true).text.includes(organ.childDescription));
      assert.ok(describeOrgan(organ, false).text.includes(organ.description));
      for (const hotspot of organ.hotspots) {
        assert.ok(hotspot.childDetail?.length > 10, `${locale}:${organ.id}:${hotspot.id}`);
        assert.ok(describeStructure(organ, hotspot, true).text.includes(hotspot.childDetail));
      }
    }
  }
});

test("all 12 languages have listening controls and safely fall back to standard explanations", async () => {
  const { ui: english } = await import("../app/i18n/ui/en.ts");
  for (const { code } of locales) {
    const { ui } = await import(`../app/i18n/ui/${code}.ts`);
    for (const key of Object.keys(english.narration)) assert.ok(ui.narration[key]?.trim(), `${code}:${key}`);
    if (["zh", "en"].includes(code)) continue;
    const { organs: content } = await import(`../app/i18n/organs/${code}.ts`);
    for (const organ of buildOrgans(content)) {
      assert.ok(describeOrgan(organ, true).text.includes(organ.description));
      for (const hotspot of organ.hotspots) assert.ok(describeStructure(organ, hotspot, true).text.includes(hotspot.detail));
    }
  }
});

test("per-narration lang overrides controller locale when matching local voices", () => {
  const utterances = [];
  const engine = {
    paused: false,
    getVoices: () => [
      { lang: "ja-JP", localService: true, name: "Japanese" },
      { lang: "en-US", localService: true, name: "English" },
    ],
    addEventListener() {},
    removeEventListener() {},
    speak(utterance) { utterances.push(utterance); },
    cancel() {},
    pause() {},
    resume() {},
  };
  const player = new SpeechController("ja-JP");
  player.connect(engine, (text) => ({ text }));
  player.read({ id: "pathway:digestion:stop:0", kind: "lesson", title: "Pancreas", text: "Pancreas sends enzymes.", lang: "en-US" });
  assert.equal(utterances.length, 1);
  assert.equal(utterances[0].lang, "en-US");
  assert.equal(utterances[0].voice.name, "English");
});
