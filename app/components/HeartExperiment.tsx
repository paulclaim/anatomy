"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Footprints, Moon, RotateCcw, Volume2, VolumeX, Zap } from "lucide-react";
import {
  formatHeartBpm,
  formatHeartBpmShort,
  heartActivityMetrics,
  heartFeedbackNarration,
  heartLevelNarration,
  heartQuestionNarration,
  type HeartActivityLevel,
  type HeartExperimentCopy,
  type HeartPrediction,
} from "../i18n/heart-experiment";
import type { Narration } from "../lib/narration";
import { LearningPage } from "./LearningPages";

const predictions: readonly HeartPrediction[] = ["faster", "slower"];
const activityLevels: readonly HeartActivityLevel[] = ["rest", "walk", "run"];

const levelIcons: Record<HeartActivityLevel, typeof Moon> = {
  rest: Moon,
  walk: Footprints,
  run: Zap,
};

const VESSEL_LOOP_PATH =
  "M 210 38 C 320 38, 368 74, 368 130 C 368 186, 320 222, 210 222 C 100 222, 52 186, 52 130 C 52 74, 100 38, 210 38 Z";

export function HeartExperiment({
  copy,
  backLabel,
  onBack,
  onPrepare,
  onAutoRead,
  onPulseSound,
}: {
  copy: HeartExperimentCopy;
  backLabel?: string;
  onBack: () => void;
  onPrepare: (item: Narration) => void;
  onAutoRead: (item: Narration) => void;
  onPulseSound?: (bpm: number) => void;
}) {
  const id = useId();
  const questionRef = useRef<HTMLLegendElement>(null);
  const pulseCallbackRef = useRef(onPulseSound);

  const [prediction, setPrediction] = useState<HeartPrediction | null>(null);
  const [level, setLevel] = useState<HeartActivityLevel>("rest");
  const [observed, setObserved] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    pulseCallbackRef.current = onPulseSound;
  }, [onPulseSound]);

  const metrics = heartActivityMetrics(level);
  const oxygenDurationMs = Math.round(3600 / metrics.oxygenSpeed);
  const feedback = observed && prediction ? copy.feedback[prediction] : null;
  const levelCopy = copy.levels[level];
  const bpmText = formatHeartBpm(copy, metrics.bpm);

  useEffect(() => {
    if (!hasInteracted || !soundOn) return;
    const triggerPulse = () => {
      pulseCallbackRef.current?.(metrics.bpm);
    };
    triggerPulse();
    const timer = window.setInterval(triggerPulse, metrics.beatDurationMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [hasInteracted, soundOn, metrics.bpm, metrics.beatDurationMs]);

  function selectPrediction(answer: HeartPrediction) {
    setPrediction(answer);
    setHasInteracted(true);
  }

  function selectLevel(nextLevel: HeartActivityLevel) {
    if (!prediction) return;
    setLevel(nextLevel);
    setHasInteracted(true);
    onAutoRead(heartLevelNarration(copy, nextLevel));
    if (nextLevel === "run" && !observed) {
      setObserved(true);
      onAutoRead(heartFeedbackNarration(copy, prediction));
    }
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    if (next) {
      setHasInteracted(true);
    }
  }

  function restart() {
    setPrediction(null);
    setLevel("rest");
    setObserved(false);
    setHasInteracted(false);
    onPrepare(heartQuestionNarration(copy));
    questionRef.current?.focus();
  }

  const stageStyle = {
    "--beat-ms": `${metrics.beatDurationMs}ms`,
    "--oxygen-ms": `${oxygenDurationMs}ms`,
  } as CSSProperties;

  return (
    <LearningPage title={copy.title} headingLang={copy.lang} className="heart-experiment">
      <div lang={copy.lang} dir="ltr">
        <div className="study-actions course-return">
          <button type="button" onClick={onBack}>
            <ArrowLeft size={17} aria-hidden />
            {backLabel ?? copy.back}
          </button>
        </div>

        <div className="heart-lab">
          <div className="pupil-notes heart-notes">
            <fieldset className="pupil-choices" disabled={observed}>
              <legend ref={questionRef} tabIndex={-1}>{copy.question}</legend>
              <div className="pupil-options">
                {predictions.map((answer) => (
                  <label key={answer}>
                    <input
                      type="radio"
                      name={`${id}-prediction`}
                      checked={prediction === answer}
                      onChange={() => selectPrediction(answer)}
                    />
                    {copy.prediction[answer]}
                  </label>
                ))}
              </div>
            </fieldset>
            <p id={`${id}-hint`} className="pupil-hint">
              {prediction ? copy.observeHint : copy.startHint}
            </p>
          </div>

          <div className="heart-observe">
            <div
              className="heart-stage"
              style={stageStyle}
              data-level={level}
              data-bpm={metrics.bpm}
            >
              <svg viewBox="0 0 420 260" role="img" aria-label={copy.diagram} style={{ display: "block", width: "100%", height: "auto" }}>
                <style>{`
                  .heart-core {
                    transform-origin: 210px 130px;
                    animation: heart-lubdub var(--beat-ms, 923ms) ease-in-out infinite;
                  }
                  .heart-pulse-ring {
                    transform-origin: 210px 130px;
                    animation: heart-ring-pulse var(--beat-ms, 923ms) ease-out infinite;
                  }
                  .heart-oxygen-dots,
                  .heart-oxygen-glow {
                    animation: heart-oxygen-flow var(--oxygen-ms, 3600ms) linear infinite;
                  }
                  @keyframes heart-lubdub {
                    0%, 100% { transform: scale(1); }
                    14% { transform: scale(1.13); }
                    28% { transform: scale(1.02); }
                    42% { transform: scale(1.09); }
                    62% { transform: scale(1); }
                  }
                  @keyframes heart-ring-pulse {
                    0% { transform: scale(0.86); opacity: 0.55; }
                    60% { transform: scale(1.28); opacity: 0; }
                    100% { transform: scale(1.28); opacity: 0; }
                  }
                  @keyframes heart-oxygen-flow {
                    from { stroke-dashoffset: 0; }
                    to { stroke-dashoffset: -1000; }
                  }
                  @media (prefers-reduced-motion: reduce) {
                    .heart-core,
                    .heart-pulse-ring,
                    .heart-oxygen-dots,
                    .heart-oxygen-glow {
                      animation: none;
                    }
                  }
                `}</style>
                <defs>
                  <radialGradient id={`${id}-stage-glow`} cx="50%" cy="50%" r="60%">
                    <stop offset="0%" stopColor="#fff9f3" />
                    <stop offset="100%" stopColor="#f8e9df" />
                  </radialGradient>
                  <linearGradient id={`${id}-heart-fill`} x1="20%" y1="10%" x2="80%" y2="95%">
                    <stop offset="0%" stopColor="#f26b5b" />
                    <stop offset="60%" stopColor="#de463a" />
                    <stop offset="100%" stopColor="#bf2f2b" />
                  </linearGradient>
                </defs>

                <rect x="0" y="0" width="420" height="260" rx="16" fill={`url(#${id}-stage-glow)`} />

                {/* Surrounding circulatory vessel loop */}
                <path d={VESSEL_LOOP_PATH} fill="none" stroke="#e5bdb5" strokeWidth="22" />
                <path d={VESSEL_LOOP_PATH} fill="none" stroke="#fdf0ec" strokeWidth="14" />
                <path
                  d="M 210 38 C 320 38, 368 74, 368 130 C 368 186, 320 222, 210 222"
                  fill="none"
                  stroke="#f5afa3"
                  strokeWidth="14"
                  opacity="0.45"
                />
                <path
                  d="M 210 222 C 100 222, 52 186, 52 130 C 52 74, 100 38, 210 38"
                  fill="none"
                  stroke="#c5d7eb"
                  strokeWidth="14"
                  opacity="0.45"
                />

                {/* Flowing oxygen dots along the vessel loop */}
                <path
                  className="heart-oxygen-glow"
                  d={VESSEL_LOOP_PATH}
                  pathLength={1000}
                  fill="none"
                  stroke="#ff7869"
                  strokeWidth="15"
                  strokeLinecap="round"
                  strokeDasharray="1 99"
                  opacity="0.32"
                />
                <path
                  className="heart-oxygen-dots"
                  d={VESSEL_LOOP_PATH}
                  pathLength={1000}
                  fill="none"
                  stroke="#d93829"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeDasharray="1 99"
                />

                {/* Clockwise flow cue chevrons */}
                <path d="M 304 49 L 315 54 L 306 62" fill="none" stroke="#8f4d44" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
                <path d="M 116 211 L 105 206 L 114 198" fill="none" stroke="#536d8a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />

                {/* Heartbeat pulse waves */}
                <g className="heart-pulse-ring">
                  <circle cx="210" cy="130" r="54" fill="none" stroke="#eb7c6b" strokeWidth="2.8" />
                  <circle cx="210" cy="130" r="68" fill="none" stroke="#f2a99e" strokeWidth="1.8" opacity="0.65" />
                </g>

                {/* Central beating heart */}
                <g className="heart-core">
                  <path
                    d="M 192 98 C 188 80, 173 80, 173 96"
                    fill="none"
                    stroke="#7b96bb"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 206 96 C 206 76, 226 70, 234 83"
                    fill="none"
                    stroke="#d9483b"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 210 176 C 176 154, 158 134, 158 114 C 158 97, 172 86, 187 86 C 198 86, 206 92, 210 101 C 214 92, 222 86, 233 86 C 248 86, 262 97, 262 114 C 262 134, 244 154, 210 176 Z"
                    fill={`url(#${id}-heart-fill)`}
                    stroke="#9f2622"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 173 106 C 169 114, 171 124, 178 133"
                    fill="none"
                    stroke="#fff5f0"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    opacity="0.48"
                  />
                  <circle cx="183" cy="140" r="2.5" fill="#fff5f0" opacity="0.48" />
                  <path
                    d="M 210 104 Q 214 128 206 152"
                    fill="none"
                    stroke="#fbd2ca"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    opacity="0.5"
                  />
                </g>

                {/* Oxygen carrier legend chip */}
                <g transform="translate(16, 234)">
                  <circle cx="8" cy="8" r="5" fill="#d93829" />
                  <text x="19" y="12" fontSize="11.5" fontWeight="600" fill="#5e4b42">
                    {copy.oxygenLegend}
                  </text>
                </g>
              </svg>

              <div
                className="heart-bpm-readout"
                role="status"
                aria-live="polite"
                style={{
                  display: "grid",
                  gap: "4px",
                  padding: "12px 16px",
                  textAlign: "center",
                }}
              >
                <span className="heart-bpm-caption" style={{ fontSize: "13px", fontWeight: 600 }}>
                  {copy.bpmCaption} · {levelCopy.label}
                </span>
                <strong
                  className="heart-bpm-value"
                  style={{ fontSize: "clamp(24px, 3.2vw, 32px)", lineHeight: 1.2, fontWeight: 800 }}
                >
                  {bpmText}
                </strong>
                <span className="heart-bpm-summary" style={{ fontSize: "13.5px" }}>
                  {levelCopy.summary}
                </span>
              </div>
            </div>

            <div className="heart-controls" style={{ display: "grid", gap: "12px", padding: "14px 16px 16px" }}>
              <div
                className="heart-levels"
                role="group"
                aria-label={copy.activityGroupLabel}
                aria-describedby={`${id}-hint`}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
                  gap: "10px",
                }}
              >
                {activityLevels.map((itemLevel) => {
                  const itemCopy = copy.levels[itemLevel];
                  const itemMetrics = heartActivityMetrics(itemLevel);
                  const active = level === itemLevel;
                  const Icon = levelIcons[itemLevel];
                  return (
                    <button
                      key={itemLevel}
                      type="button"
                      className="heart-level-btn"
                      data-level={itemLevel}
                      aria-pressed={active}
                      disabled={!prediction}
                      onClick={() => selectLevel(itemLevel)}
                      style={{
                        minHeight: "56px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "4px",
                        padding: "10px 8px",
                        cursor: prediction ? "pointer" : "default",
                      }}
                    >
                      <Icon size={20} aria-hidden />
                      <strong>{itemCopy.label}</strong>
                      <small>{formatHeartBpmShort(copy, itemMetrics.bpm)}</small>
                    </button>
                  );
                })}
              </div>

              <div className="heart-sound-row" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
                <button
                  type="button"
                  className="heart-sound-toggle"
                  aria-pressed={soundOn}
                  onClick={toggleSound}
                  style={{
                    minHeight: "44px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                    padding: "8px 14px",
                    cursor: "pointer",
                  }}
                >
                  {soundOn ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
                  <span>
                    {copy.soundToggleLabel}
                    {copy.lang === "zh" ? "：" : ": "}
                    {soundOn ? copy.soundOn : copy.soundOff}
                  </span>
                </button>
                <span className="heart-sound-hint" style={{ fontSize: "13px" }}>
                  {copy.soundHint}
                </span>
              </div>
            </div>
          </div>

          <div className="pupil-result" role="status">
            {feedback && (
              <p>
                <strong>{feedback}</strong> {copy.explanation}
              </p>
            )}
          </div>
        </div>

        {observed && (
          <div className="pupil-follow-up">
            <details className="pupil-route">
              <summary>{copy.route}</summary>
              <ol>
                {copy.stops.map(({ name, detail }, index) => (
                  <li key={name}>
                    <h2>{name}</h2>
                    <p>{detail}</p>
                    {index < copy.stops.length - 1 && (
                      <ArrowRight className="pupil-route-arrow" size={18} aria-hidden />
                    )}
                  </li>
                ))}
              </ol>
              <a className="study-source" href={copy.sourceUrl}>
                {copy.source}
              </a>
            </details>
            <div className="study-actions">
              <button type="button" onClick={restart}>
                <RotateCcw size={16} aria-hidden />
                {copy.retry}
              </button>
            </div>
          </div>
        )}
      </div>
    </LearningPage>
  );
}
