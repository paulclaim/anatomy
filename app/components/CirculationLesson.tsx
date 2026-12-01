"use client";

import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CircleUserRound } from "lucide-react";
import { circulationOrder, circulationSource, getCirculationCopy } from "../i18n/circulation";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { getViewerCopy } from "../i18n/viewer";
import type { UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { LearningPage } from "./LearningPages";
import { OrganArt } from "./OrganArt";

const stops = [
  { organ: null, arrow: ArrowUp, oxygen: "low" },
  { organ: "heart", arrow: ArrowRight, oxygen: "low" },
  { organ: "lungs", arrow: ArrowDown, oxygen: "high" },
  { organ: "heart", arrow: ArrowLeft, oxygen: "high" },
] as const;
const choices = [3, 0, 2, 1];

export function CirculationLesson({ locale, t, copy, heart, lungs, onBack, onExplore, onHeartDiagram, onLesson }: {
  locale: string;
  t: UiDictionary;
  copy: LearningCopy;
  heart: Organ;
  lungs: Organ;
  onBack: () => void;
  onExplore: (id: OrganId) => void;
  onHeartDiagram: () => void;
  onLesson: (id: OrganId) => void;
}) {
  const text = getCirculationCopy(locale);
  const lang = locale === "zh" ? "zh" : "en";
  const [active, setActive] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const currentOrgan = stops[active].organ;
  const finished = answers.length === circulationOrder.length;
  const correct = finished && circulationOrder.every((stop, index) => stop === answers[index]);

  return (
    <LearningPage title={text.title} headingLang={lang} className="circulation-lesson">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}><ArrowLeft className="study-arrow" size={16} aria-hidden />{t.nav.systems}</button>
      </div>
      <p lang={lang} className="circulation-intro">{text.intro}</p>
      <div className="circulation-layout">
        <div className="study-sheet circulation-diagram">
          <ol className="circulation-route" lang={lang} aria-label={text.loop}>
            {stops.map(({ organ, arrow: Arrow, oxygen }, index) => (
              <li key={index} data-oxygen={oxygen}>
                <button type="button" aria-pressed={index === active} onClick={() => setActive(index)}>
                  {organ ? <OrganArt organ={organ === "heart" ? heart : lungs} asset="thumb" alt="" size={58} />
                    : <CircleUserRound size={44} strokeWidth={1.4} aria-hidden />}
                  <span>{text.stops[index].name}</span>
                </button>
                <Arrow className="circulation-arrow" aria-hidden />
              </li>
            ))}
          </ol>
          <div className="circulation-legend" lang={lang}>
            <span data-oxygen="low">{text.low}</span><span data-oxygen="high">{text.high}</span>
          </div>
        </div>
        <article className="study-sheet circulation-description">
          <div lang={lang} aria-live="polite">
            <h2>{text.stops[active].name}</h2>
            <p>{text.stops[active].detail}</p>
          </div>
          <div className="study-actions">
            {currentOrgan && (
              <>
                <button type="button" onClick={() => onExplore(currentOrgan)}>{copy.openModel}</button>
                {currentOrgan === "heart" && (
                  <button type="button" onClick={onHeartDiagram}>{getViewerCopy(locale).heartDiagram}</button>
                )}
                <button type="button" onClick={() => onLesson(currentOrgan)}>{t.nav.lessons}</button>
              </>
            )}
            <button type="button" className="study-primary" onClick={() => setActive((active + 1) % stops.length)}>
              {copy.nextStep}<ArrowRight className="study-arrow" size={16} aria-hidden />
            </button>
          </div>
        </article>
      </div>
      <article className="study-sheet circulation-quiz">
        <h2 lang={lang}>{text.quiz}</h2>
        <p lang={lang}>{text.prompt}</p>
        <ol className="circulation-sequence" lang={lang} aria-live="polite">
          {choices.map((_, index) => (
            <li key={index}>{answers[index] === undefined ? <span aria-hidden>{index + 1}</span> : text.stops[answers[index]].name}</li>
          ))}
        </ol>
        <div className="study-actions">
          {choices.map((index) => (
            <button key={index} type="button" lang={lang} disabled={answers.includes(index)}
              onClick={() => setAnswers((previous) => previous.includes(index) ? previous : [...previous, index])}>{text.stops[index].name}</button>
          ))}
        </div>
        {finished && (
          <p role="status" className="course-feedback">
            <strong>{correct ? t.quiz.correct : t.quiz.wrong}</strong>
            {!correct && <span lang={lang}> {text.tryAgain} <bdi>{circulationOrder.map((index) => text.stops[index].name).join(" → ")}</bdi></span>}
          </p>
        )}
        {answers.length > 0 && <div className="study-actions">
          <button type="button" onClick={() => setAnswers([])}>{t.quiz.retry}</button>
        </div>}
      </article>
      <a className="study-source" href={circulationSource} lang={lang}>{text.source}</a>
    </LearningPage>
  );
}
