"use client";

import { useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import {
  cochleaResonancePosition,
  cochleaSpiralPoint,
  earFeedbackNarration,
  earQuestionNarration,
  type EarExperimentCopy,
  type EarPrediction,
} from "../i18n/ear-experiment";
import type { Narration } from "../lib/narration";
import { playEarTone } from "../lib/sound-effects";
import { LearningPage } from "./LearningPages";

const predictions = ["base", "apex"] as const;
const highestPitch = 100;

export function EarExperiment({ copy, backLabel, onBack, onPrepare, onAutoRead }: {
  copy: EarExperimentCopy;
  backLabel?: string;
  onBack: () => void;
  onPrepare: (item: Narration) => void;
  onAutoRead: (item: Narration) => void;
}) {
  const id = useId();
  const questionRef = useRef<HTMLLegendElement>(null);
  const [prediction, setPrediction] = useState<EarPrediction | null>(null);
  const [pitch, setPitch] = useState(20);
  const [loudness, setLoudness] = useState(50);
  const [observed, setObserved] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  const feedback = observed && prediction ? copy.feedback[prediction] : null;
  const activeU = cochleaResonancePosition(pitch);
  const activePoint = cochleaSpiralPoint(activeU);
  const basePoint = cochleaSpiralPoint(0.06);
  const apexPoint = cochleaSpiralPoint(0.95);
  const band = pitch < 34 ? "low" : pitch < 68 ? "mid" : "high";
  const amplitude = 0.35 + 0.65 * (loudness / 100);
  const waveCount = 2 + Math.round((pitch / 100) * 3);

  const spiralPath = useMemo(() => {
    const steps = 90;
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const pt = cochleaSpiralPoint(i / steps);
      return `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    });
    return points.join(" ");
  }, []);

  const spiralNodes = useMemo(
    () => Array.from({ length: 9 }, (_, i) => {
      const u = 0.08 + (i / 8) * 0.82;
      return { u, ...cochleaSpiralPoint(u) };
    }),
    [],
  );

  function changePitch(value: number) {
    setPitch(value);
    if (prediction && soundOn) playEarTone(value, loudness);
    if (!observed && prediction && value === highestPitch) {
      setObserved(true);
      onAutoRead(earFeedbackNarration(copy, prediction));
    }
  }

  function changeLoudness(value: number) {
    setLoudness(value);
    if (prediction && soundOn) playEarTone(pitch, value);
  }

  function restart() {
    setPrediction(null);
    setPitch(20);
    setLoudness(50);
    setObserved(false);
    onPrepare(earQuestionNarration(copy));
    questionRef.current?.focus();
  }

  const stageStyle = {
    "--amp": amplitude,
    "--freq": `${(1.6 - (pitch / 100) * 1.05).toFixed(2)}s`,
  } as CSSProperties;

  return (
    <LearningPage title={copy.title} headingLang={copy.lang} className="ear-experiment">
      <div lang={copy.lang} dir="ltr">
        <div className="study-actions course-return">
          <button type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden />{backLabel ?? copy.back}</button>
        </div>

        <div className="ear-lab">
          <div className="pupil-notes">
            <fieldset className="pupil-choices" disabled={observed}>
              <legend ref={questionRef} tabIndex={-1}>{copy.question}</legend>
              <div className="pupil-options">
                {predictions.map((answer) => (
                  <label key={answer}>
                    <input type="radio" name={`${id}-prediction`} checked={prediction === answer}
                      onChange={() => setPrediction(answer)} />
                    {copy.prediction[answer]}
                  </label>
                ))}
              </div>
            </fieldset>
            <p id={`${id}-hint`} className="pupil-hint">
              {prediction ? copy.observeHint : copy.startHint}
            </p>
          </div>

          <div className="ear-observe">
            <div className="ear-stage" style={stageStyle}>
              <svg viewBox="0 0 460 232" role="img" aria-label={copy.diagram}>
                {/* Ear canal walls */}
                <path d="M 38 78 Q 92 84 148 86" fill="none" stroke="#c89f86" strokeWidth="7" strokeLinecap="round" />
                <path d="M 38 154 Q 92 148 148 146" fill="none" stroke="#c89f86" strokeWidth="7" strokeLinecap="round" />
                <path d="M 40 82 Q 96 87 147 89 L 147 143 Q 96 145 40 150 Z" fill="#f6e3d3" opacity="0.65" />

                {/* Sound wave arcs */}
                {Array.from({ length: waveCount }, (_, idx) => {
                  const x = 36 + idx * (74 / waveCount);
                  const h = 14 + amplitude * 14;
                  return (
                    <path
                      key={idx}
                      className="ear-wave-arc"
                      d={`M ${x} ${116 - h} Q ${x + 12} 116 ${x} ${116 + h}`}
                      fill="none"
                      stroke="#5d7f9d"
                      strokeWidth={1.6 + amplitude * 2.1}
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Eardrum */}
                <g className="ear-eardrum" style={{ transformOrigin: "148px 116px" }}>
                  <ellipse cx="148" cy="116" rx="7" ry="29" transform="rotate(-12 148 116)"
                    fill="#ebd3c3" stroke="#9d584b" strokeWidth="2.5" />
                </g>

                {/* Ossicles (malleus, incus, stapes) */}
                <g className="ear-ossicles" style={{ transformOrigin: "152px 116px" }}>
                  <path d="M 149 116 L 172 95 L 188 102 L 194 116 L 218 116"
                    fill="none" stroke="#eadcc8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M 149 116 L 172 95 L 188 102 L 194 116 L 218 116"
                    fill="none" stroke="#8c715c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  <ellipse cx="220" cy="116" rx="4" ry="11" fill="#d9be9f" stroke="#7d624d" strokeWidth="2" />
                </g>

                {/* Spiral cochlea */}
                <path d="M 222 116 Q 248 116 270 116" fill="none" stroke="#c39e90" strokeWidth="18" strokeLinecap="round" />
                <path d={spiralPath} fill="none" stroke="#e4cbbd" strokeWidth="26" strokeLinecap="round" />
                <path d={spiralPath} fill="none" stroke="#b98679" strokeWidth="14" strokeLinecap="round" opacity="0.5" />
                <path d={spiralPath} fill="none" stroke="#fdf5ee" strokeWidth="6" strokeLinecap="round" />

                {/* Frequency nodes along the spiral */}
                {spiralNodes.map((node, index) => {
                  const distance = Math.abs(node.u - activeU);
                  const isHot = distance < 0.14;
                  return (
                    <circle
                      key={index}
                      cx={node.x}
                      cy={node.y}
                      r={isHot ? 5.5 : 3}
                      fill={isHot ? "#df6a4f" : "#c79e8d"}
                      opacity={isHot ? 1 : 0.55}
                    />
                  );
                })}

                {/* Active cochlear resonance highlight */}
                <circle cx={activePoint.x} cy={activePoint.y} r={10 + amplitude * 6}
                  fill="#ee7c6a" opacity="0.28" />
                <circle cx={activePoint.x} cy={activePoint.y} r="6.5"
                  fill="#df5b43" stroke="#fffaf3" strokeWidth="2" />

                {/* Labels */}
                <text x="148" y="168" textAnchor="middle" fontSize="11" fill="#5e4b42" fontWeight="600">{copy.partLabels.eardrum}</text>
                <text x="184" y="76" textAnchor="middle" fontSize="11" fill="#5e4b42" fontWeight="600">{copy.partLabels.ossicles}</text>
                <text x="334" y="28" textAnchor="middle" fontSize="12" fill="#5e4b42" fontWeight="700">{copy.partLabels.cochlea}</text>
                <line x1={basePoint.x - 4} y1={basePoint.y + 16} x2="254" y2="162"
                  stroke="#365b47" strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity="0.7" />
                <text x="248" y="176" textAnchor="middle" fontSize="10.5" fill="#365b47" fontWeight="600">
                  {copy.partLabels.base}
                </text>
                <line x1={apexPoint.x} y1={apexPoint.y + 4} x2="338" y2="202"
                  stroke="#525e9e" strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity="0.7" />
                <circle cx={apexPoint.x} cy={apexPoint.y} r="2.5" fill="#525e9e" />
                <text x="338" y="216" textAnchor="middle" fontSize="10.5" fill="#525e9e" fontWeight="600">
                  {copy.partLabels.apex}
                </text>
              </svg>
              <div className="ear-zone-badge" role="status" aria-live="polite">
                {copy.zoneLabel[band]}
              </div>
            </div>

            <div className="ear-controls">
              <div className="ear-control-row">
                <label htmlFor={`${id}-pitch`}>{copy.pitch}</label>
                <input id={`${id}-pitch`} type="range" min={0} max={highestPitch} step={10}
                  value={pitch} disabled={!prediction} aria-describedby={`${id}-hint`}
                  aria-valuetext={pitch === 0 ? copy.lowPitch : pitch === highestPitch ? copy.highPitch : `${pitch}%`}
                  onChange={(event) => changePitch(event.currentTarget.valueAsNumber)} />
                <div className="pupil-light-labels" aria-hidden="true">
                  <span>{copy.lowPitch}</span>
                  <span>{copy.highPitch}</span>
                </div>
              </div>

              <div className="ear-control-row">
                <label htmlFor={`${id}-loudness`}>{copy.loudness}</label>
                <input id={`${id}-loudness`} type="range" min={10} max={100} step={10}
                  value={loudness} disabled={!prediction}
                  aria-valuetext={loudness === 10 ? copy.soft : loudness === 100 ? copy.loud : `${loudness}%`}
                  onChange={(event) => changeLoudness(event.currentTarget.valueAsNumber)} />
                <div className="pupil-light-labels" aria-hidden="true">
                  <span><Volume1 size={15} />{copy.soft}</span>
                  <span><Volume2 size={15} />{copy.loud}</span>
                </div>
              </div>

              <div className="study-actions">
                <button type="button" aria-pressed={soundOn} onClick={() => setSoundOn((current) => !current)}>
                  {soundOn ? <Volume2 size={16} aria-hidden /> : <VolumeX size={16} aria-hidden />}
                  {soundOn ? copy.soundOn : copy.soundOff}
                </button>
                <button type="button" className="study-primary" disabled={!prediction || !soundOn}
                  onClick={() => { if (prediction && soundOn) playEarTone(pitch, loudness); }}>
                  <Play size={16} aria-hidden />
                  {copy.previewTone}
                </button>
              </div>
            </div>
          </div>

          <div className="pupil-result" role="status">
            {feedback && <p><strong>{feedback}</strong> {copy.explanation}</p>}
          </div>
        </div>

        {observed && (
          <div className="pupil-follow-up">
            <details className="pupil-route">
              <summary>{copy.route}</summary>
              <ol>
                {copy.stops.map(({ name, detail }, index) => (
                  <li key={name}>
                    <h2>{name}</h2><p>{detail}</p>
                    {index < copy.stops.length - 1 && <ArrowRight className="pupil-route-arrow" size={18} aria-hidden />}
                  </li>
                ))}
              </ol>
              <a className="study-source" href="https://www.nidcd.nih.gov/health/how-do-we-hear">{copy.source}</a>
            </details>
            <div className="study-actions"><button type="button" onClick={restart}>{copy.retry}</button></div>
          </div>
        )}
      </div>
    </LearningPage>
  );
}
