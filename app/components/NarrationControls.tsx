"use client";

import { Headphones, Pause, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import type { UiDictionary } from "../i18n/types";
import type { Narration } from "../lib/narration";
import { SPEECH_RATES, type SpeechController, type SpeechState } from "../lib/speech-controller";

export function NarrationControls({ player, state, fallback, t, hasChildren, showCurrentTitle, onModeChange }: {
  player: SpeechController;
  state: SpeechState;
  fallback: Narration;
  t: UiDictionary["narration"];
  hasChildren: boolean;
  showCurrentTitle?: boolean;
  onModeChange: (childrenMode: boolean) => void;
}) {
  const speaking = state.status === "speaking";
  const paused = state.status === "paused";
  const available = state.supported === true;
  const content = state.current ?? fallback;
  const message = state.supported === false ? t.unsupported
    : state.problem === "voice" ? t.noVoice
    : state.problem ? t.error
    : speaking ? `${t.speaking} · ${content.title}`
    : paused ? `${t.paused} · ${content.title}`
    : showCurrentTitle ? content.title
    : t.ready;

  return (
    <section className="narration-panel" aria-label={t.title}>
      <div className="narration-heading"><Headphones size={21} aria-hidden /><strong>{t.title}</strong></div>
      {hasChildren && (
        <div className="narration-modes" role="group" aria-label={t.mode}>
          <button type="button" aria-pressed={state.childrenMode} onClick={() => onModeChange(true)}>{t.children}</button>
          <button type="button" aria-pressed={!state.childrenMode} onClick={() => onModeChange(false)}>{t.standard}</button>
        </div>
      )}
      <label className="narration-automatic">
        <input type="checkbox" checked={state.automatic} disabled={!available} onChange={(event) => player.setAutomatic(event.target.checked)} />
        <span>{t.automatic}</span>
      </label>
      <div className="narration-playback" role="group" aria-label={t.title}>
        <button type="button" className="narration-primary" disabled={!available} onClick={() => {
          if (speaking) player.pause();
          else if (paused) player.resume();
          else player.read(content);
        }}>
          {speaking ? <Pause size={16} aria-hidden /> : paused ? <Play size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
          {speaking ? t.pause : paused ? t.resume : t.play}
        </button>
        <button type="button" disabled={!available} onClick={() => player.read(content)}><RotateCcw size={15} aria-hidden />{t.replay}</button>
        <button type="button" disabled={!available || (!speaking && !paused)} onClick={player.stop}><Square size={13} aria-hidden />{t.stop}</button>
      </div>
      <label className="narration-speed">
        <span>{t.speed}</span>
        <select aria-label={t.speed} value={state.rate} onChange={(event) => player.setRate(Number(event.target.value))}>
          {SPEECH_RATES.map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
        </select>
      </label>
      <p className={`narration-status ${state.problem || state.supported === false ? "has-problem" : ""}`} role="status" aria-live="polite">{message}</p>
    </section>
  );
}
