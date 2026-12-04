"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Moon, Sun } from "lucide-react";
import {
  pupilFeedbackNarration, pupilQuestionNarration, type PupilExperimentCopy, type PupilPrediction,
} from "../i18n/pupil-experiment";
import type { Narration } from "../lib/narration";
import { LearningPage } from "./LearningPages";

const predictions = ["larger", "smaller"] as const;
const brightest = 100;

export function PupilExperiment({ copy, backLabel, onBack, onPrepare, onAutoRead }: {
  copy: PupilExperimentCopy;
  backLabel?: string;
  onBack: () => void;
  onPrepare: (item: Narration) => void;
  onAutoRead: (item: Narration) => void;
}) {
  const id = useId();
  const questionRef = useRef<HTMLLegendElement>(null);
  const [prediction, setPrediction] = useState<PupilPrediction | null>(null);
  const [light, setLight] = useState(0);
  const [observed, setObserved] = useState(false);
  const feedback = observed && prediction ? copy.feedback[prediction] : null;
  const lightFraction = light / brightest;

  function changeLight(value: number) {
    setLight(value);
    if (!observed && prediction && value === brightest) {
      setObserved(true);
      onAutoRead(pupilFeedbackNarration(copy, prediction));
    }
  }

  function restart() {
    setPrediction(null);
    setLight(0);
    setObserved(false);
    onPrepare(pupilQuestionNarration(copy));
    questionRef.current?.focus();
  }

  return (
    <LearningPage title={copy.title} headingLang={copy.lang} className="pupil-experiment">
      <div lang={copy.lang} dir="ltr">
        <div className="study-actions course-return">
          <button type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden />{backLabel ?? copy.back}</button>
        </div>
        <div className="pupil-lab">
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

          <div className="pupil-observe">
            <div className="pupil-stage" role="img" aria-label={copy.diagram}
              style={{ "--light": lightFraction, "--pupil-size": `${68 - 43 * lightFraction}%` } as CSSProperties}>
              <div className="pupil-eye" aria-hidden="true">
                <div className="pupil-iris"><div className="pupil-aperture" /></div>
              </div>
            </div>
            <div className="pupil-controls">
              <label htmlFor={`${id}-light`}>{copy.light}</label>
              <input id={`${id}-light`} type="range" min={0} max={brightest} step={10}
                value={light} disabled={!prediction} aria-describedby={`${id}-hint`}
                aria-valuetext={light === 0 ? copy.dim : light === brightest ? copy.bright : `${light}%`}
                onChange={(event) => changeLight(event.currentTarget.valueAsNumber)} />
              <div className="pupil-light-labels" aria-hidden="true">
                <span><Moon size={15} />{copy.dim}</span>
                <span><Sun size={16} />{copy.bright}</span>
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
              <a className="study-source" href="https://www.ncbi.nlm.nih.gov/books/NBK11145/">{copy.source}</a>
            </details>
            <div className="study-actions"><button type="button" onClick={restart}>{copy.retry}</button></div>
          </div>
        )}
      </div>
    </LearningPage>
  );
}
