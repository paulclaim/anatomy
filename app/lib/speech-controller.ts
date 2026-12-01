import type { Narration } from "./narration";

export const SPEECH_RATES = [0.7, 0.85, 1, 1.2] as const;
export type SpeechProblem = "unsupported" | "voice" | "playback";
export type SpeechState = {
  supported: boolean | null;
  automatic: boolean;
  childrenMode: boolean;
  rate: number;
  status: "idle" | "speaking" | "paused" | "error";
  problem: SpeechProblem | null;
  current: Narration | null;
};

const STORAGE_KEY = "anatomy-listening-v1";
type PreferencesStorage = Pick<Storage, "getItem" | "setItem">;
type UtteranceFactory = (text: string) => SpeechSynthesisUtterance;

/** One player owns the browser queue. Revision checks discard late events from
 * canceled utterances, so rapid organ/structure clicks cannot restart old audio. */
export class SpeechController {
  private initial: SpeechState = {
    supported: null, automatic: true, childrenMode: true, rate: 0.85,
    status: "idle", problem: null, current: null,
  };
  private state = this.initial;
  private listeners = new Set<() => void>();
  private engine: SpeechSynthesis | null = null;
  private factory: UtteranceFactory | null = null;
  private storage: PreferencesStorage | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  // Retain the utterance until its events finish (some engines otherwise GC it).
  private utterance: SpeechSynthesisUtterance | null = null;
  private revision = 0;
  private cursor = 0;
  private boundary = 0;
  private rateChangedWhilePaused = false;

  constructor(private language: string) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  getSnapshot = () => this.state;
  getServerSnapshot = () => this.initial;

  private update(patch: Partial<SpeechState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  private save() {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify({
        automatic: this.state.automatic,
        childrenMode: this.state.childrenMode,
        rate: this.state.rate,
      }));
    } catch { /* Listening still works when storage is disabled or full. */ }
  }

  private refreshVoices = () => { this.voices = this.engine?.getVoices() ?? []; };

  connect(engine: SpeechSynthesis | null, factory: UtteranceFactory | null, storage: PreferencesStorage | null = null) {
    this.engine = engine;
    this.factory = factory;
    this.storage = storage;
    const preferences: Partial<SpeechState> = {};
    try {
      const saved = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "null");
      if (saved && typeof saved === "object") {
        if (typeof saved.automatic === "boolean") preferences.automatic = saved.automatic;
        if (typeof saved.childrenMode === "boolean") preferences.childrenMode = saved.childrenMode;
        if (SPEECH_RATES.some((rate) => rate === saved.rate)) preferences.rate = saved.rate;
      }
    } catch { /* Ignore damaged or unavailable preferences. */ }
    this.refreshVoices();
    engine?.addEventListener("voiceschanged", this.refreshVoices);
    this.update({ ...preferences, supported: Boolean(engine && factory) });
    return () => {
      this.stop();
      engine?.removeEventListener("voiceschanged", this.refreshVoices);
      this.engine = null;
      this.factory = null;
      this.storage = null;
    };
  }

  private cancel() {
    this.revision += 1;
    this.utterance = null;
    this.rateChangedWhilePaused = false;
    this.engine?.cancel();
    // cancel() clears the queue but does not clear the synthesis pause flag.
    if (this.engine?.paused) this.engine.resume();
  }

  prepare = (content: Narration) => {
    this.cancel();
    this.cursor = this.boundary = 0;
    this.update({ current: content, status: "idle", problem: null });
  };

  clear = () => {
    this.cancel();
    this.cursor = this.boundary = 0;
    this.update({ current: null, status: "idle", problem: null });
  };

  read = (content: Narration) => {
    this.prepare(content);
    if (!this.engine || !this.factory) {
      this.update({ status: "error", problem: "unsupported" });
      return;
    }
    this.update({ status: "speaking" });
    this.sayNext();
  };

  autoRead = (content: Narration) => {
    if (this.state.automatic) this.read(content);
    else this.prepare(content);
  };

  private sayNext() {
    const { current } = this.state;
    if (!current || !this.engine || !this.factory) return;
    const remaining = current.text.slice(this.cursor);
    if (!remaining.trim()) {
      this.update({ status: "idle" });
      return;
    }
    // Short sentences avoid long-utterance limits and give all engines useful
    // restart points even if they do not emit word boundary events.
    const sentence = remaining.match(/^[^.!?。！？;；\n]*[.!?。！？;；\n]+\s*/)?.[0] ?? remaining;
    let length = Math.min(sentence.length, 180);
    if (sentence.length > length) {
      const space = sentence.lastIndexOf(" ", length);
      if (space > 60) length = space + 1;
    }
    const text = remaining.slice(0, length);
    const activeLanguage = current.lang ?? this.language;
    const normalize = (language: string) => language.replace(/_/g, "-").toLowerCase();
    const language = normalize(activeLanguage);
    const matches = this.voices.filter((voice) => normalize(voice.lang).split("-")[0] === language.split("-")[0]);
    const voice = matches.find((voice) => normalize(voice.lang) === language && voice.localService)
      ?? matches.find((voice) => normalize(voice.lang) === language)
      ?? matches.find((voice) => voice.localService) ?? matches[0];
    if (this.voices.length && !voice) {
      this.update({ status: "error", problem: "voice" });
      return;
    }
    const utterance = this.factory(text);
    this.utterance = utterance;
    utterance.lang = activeLanguage;
    if (voice) utterance.voice = voice;
    utterance.rate = this.state.rate;
    const revision = this.revision;
    const start = this.cursor;
    this.boundary = start;
    utterance.onboundary = (event) => {
      if (revision === this.revision) this.boundary = start + event.charIndex;
    };
    utterance.onend = () => {
      if (revision !== this.revision) return;
      this.utterance = null;
      this.cursor = this.boundary = start + text.length;
      if (this.state.status !== "paused") this.sayNext();
    };
    utterance.onerror = (event) => {
      if (revision !== this.revision) return;
      this.utterance = null;
      this.update({
        status: "error",
        problem: ["voice-unavailable", "language-unavailable", "synthesis-unavailable"].includes(event.error) ? "voice" : "playback",
      });
    };
    try {
      this.engine.speak(utterance);
    } catch {
      this.update({ status: "error", problem: "playback" });
    }
  }

  pause = () => {
    if (this.state.status !== "speaking") return;
    this.engine?.pause();
    this.update({ status: "paused" });
  };

  resume = () => {
    if (this.state.status !== "paused") return;
    if (this.rateChangedWhilePaused) {
      this.cursor = this.boundary;
      this.cancel();
      this.update({ status: "speaking" });
      this.sayNext();
    } else {
      this.update({ status: "speaking" });
      this.engine?.resume();
      if (!this.utterance) this.sayNext();
    }
  };

  replay = () => { if (this.state.current) this.read(this.state.current); };

  stop = () => {
    this.cancel();
    this.cursor = this.boundary = 0;
    this.update({ status: "idle", problem: null });
  };

  setAutomatic = (automatic: boolean) => {
    if (!automatic) this.stop();
    this.update({ automatic });
    this.save();
  };

  setChildrenMode = (childrenMode: boolean) => {
    this.update({ childrenMode });
    this.save();
  };

  setRate = (rate: number) => {
    if (!SPEECH_RATES.some((allowed) => allowed === rate) || rate === this.state.rate) return;
    const { status } = this.state;
    this.update({ rate });
    this.save();
    if (status === "speaking") {
      this.cursor = this.boundary;
      this.cancel();
      this.sayNext();
    } else if (status === "paused") {
      this.rateChangedWhilePaused = true;
    }
  };
}
