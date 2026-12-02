"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CircleUserRound, Droplet, Hand, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  getPathway,
  pathwayFeedbackNarration,
  pathwayQuizNarration,
  pathwayStopNarration,
  type PathwayId,
} from "../i18n/pathways";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { getReviewCopy } from "../i18n/review";
import { getViewerCopy } from "../i18n/viewer";
import type { UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import type { Narration } from "../lib/narration";
import { pathwayQuizResult, type PathwayProgress } from "../lib/pathway-progress";
import { recordPracticeAnswer } from "../lib/practice-review";
import { LearningPage } from "./LearningPages";
import { OrganArt } from "./OrganArt";

const loopArrows = [ArrowUp, ArrowRight, ArrowDown, ArrowLeft] as const;
const flowArrows = [ArrowRight, ArrowDown, ArrowLeft, null] as const;
const fallbackIcons = { body: CircleUserRound, hand: Hand, drop: Droplet } as const;

export function SystemPathwayLesson({
  pathwayId,
  locale,
  t,
  copy,
  organs,
  progress,
  reviewing,
  canRead,
  onProgress,
  onPrepare,
  onAutoRead,
  onRead,
  onBack,
  onExplore,
  onHeartDiagram,
  onLesson,
}: {
  pathwayId: PathwayId;
  locale: string;
  t: UiDictionary;
  copy: LearningCopy;
  organs: Record<OrganId, Organ>;
  progress: PathwayProgress;
  reviewing: boolean;
  canRead: boolean;
  onProgress: (progress: PathwayProgress) => void;
  onPrepare: (item: Narration) => void;
  onAutoRead: (item: Narration) => void;
  onRead: (item: Narration) => void;
  onBack: () => void;
  onExplore: (id: OrganId) => void;
  onHeartDiagram: () => void;
  onLesson: (id: OrganId) => void;
}) {
  const pathway = getPathway(pathwayId, locale);
  const lang = pathway.contentLang;
  const arrows = pathway.loop ? loopArrows : flowArrows;
  const { step: active, completed } = progress;
  const [reviewAnswers, setReviewAnswers] = useState<readonly number[]>([]);
  const answers = reviewing ? reviewAnswers : progress.answers;
  const currentStop = pathway.stops[active];
  const currentOrgan = currentStop.organ;
  const result = pathwayQuizResult(pathway.order, answers);
  const doneRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (reviewing && result !== null) doneRef.current?.focus();
  }, [reviewing, result]);

  const selectStop = (index: number) => {
    onProgress({ ...progress, step: index });
    onAutoRead(pathwayStopNarration(pathwayId, locale, index));
  };

  const chooseStop = (index: number) => {
    if (answers.includes(index)) return;
    const next = [...answers, index];
    const result = pathwayQuizResult(pathway.order, next);
    if (result !== null) recordPracticeAnswer({ kind: "pathway", id: pathwayId }, result, reviewing);
    if (reviewing) setReviewAnswers(next);
    else onProgress({ ...progress, answers: next, completed: completed || result === true });
    if (result !== null) onAutoRead(pathwayFeedbackNarration(pathwayId, locale, result, reviewing));
  };

  return (
    <LearningPage title={pathway.title} headingLang={lang} className="circulation-lesson">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}>
          <ArrowLeft className="study-arrow" size={16} aria-hidden />
          {reviewing ? getReviewCopy(locale).today : t.nav.systems}
        </button>
      </div>
      {!reviewing && <>
        <p lang={lang} className="circulation-intro">
          {pathway.intro}
        </p>
        <div className="circulation-layout">
          <div className="study-sheet circulation-diagram">
            <ol
              className={`circulation-route${pathway.loop ? "" : " pathway-flow"}`}
              lang={lang}
              aria-label={pathway.routeLabel}
            >
              {pathway.stops.map((stop, index) => {
                const Arrow = arrows[index];
                const Icon = fallbackIcons[stop.fallbackIcon ?? "body"];
                return (
                  <li key={index} data-phase={stop.phase}>
                    <button type="button" aria-pressed={index === active} onClick={() => selectStop(index)}>
                      {stop.organ ? (
                        <OrganArt organ={organs[stop.organ]} asset="thumb" alt="" size={58} />
                      ) : (
                        <Icon size={44} strokeWidth={1.4} aria-hidden />
                      )}
                      <span>{stop.name}</span>
                    </button>
                    {Arrow && <Arrow className="circulation-arrow" aria-hidden />}
                  </li>
                );
              })}
            </ol>
            <div className="circulation-legend" lang={lang}>
              {pathway.legend.map(({ phase, label }) => (
                <span key={phase} data-phase={phase}>
                  {label}
                </span>
              ))}
            </div>
          </div>
          <article className="study-sheet circulation-description">
            <div lang={lang} aria-live="polite">
              <h2>{currentStop.name}</h2>
              <p>{currentStop.detail}</p>
            </div>
            <div className="study-actions">
              <button
                type="button"
                disabled={!canRead}
                onClick={() => onRead(pathwayStopNarration(pathwayId, locale, active))}
              >
                <Volume2 size={16} aria-hidden />
                {t.narration.play}
              </button>
              {currentOrgan && (
                <>
                  <button type="button" onClick={() => onExplore(currentOrgan)}>
                    {copy.openModel}
                  </button>
                  {currentOrgan === "heart" && (
                    <button type="button" onClick={onHeartDiagram}>
                      {getViewerCopy(locale).heartDiagram}
                    </button>
                  )}
                  <button type="button" onClick={() => onLesson(currentOrgan)}>
                    {t.nav.lessons}
                  </button>
                </>
              )}
              <button
                type="button"
                className="study-primary"
                onClick={() => selectStop((active + 1) % pathway.stops.length)}
              >
                {copy.nextStep}
                <ArrowRight className="study-arrow" size={16} aria-hidden />
              </button>
            </div>
          </article>
        </div>
      </>}
      <article className="study-sheet circulation-quiz">
        <h2 lang={lang}>{pathway.quiz}</h2>
        <p lang={lang}>{pathway.prompt}</p>
        <div className="study-actions">
          <button type="button" disabled={!canRead} onClick={() => onRead(pathwayQuizNarration(pathwayId, locale))}>
            <Volume2 size={16} aria-hidden />
            {t.narration.readQuestion}
          </button>
        </div>
        <ol className="circulation-sequence" lang={lang} aria-live="polite">
          {pathway.choices.map((_, index) => (
            <li key={index}>
              {answers[index] === undefined ? <span aria-hidden>{index + 1}</span> : pathway.stops[answers[index]].name}
            </li>
          ))}
        </ol>
        <div className="study-actions">
          {pathway.choices.map((index) => (
            <button
              key={index}
              type="button"
              lang={lang}
              disabled={answers.includes(index)}
              onClick={() => chooseStop(index)}
            >
              {pathway.stops[index].name}
            </button>
          ))}
        </div>
        {result !== null && (
          <p role="status" className="course-feedback">
            <strong>{result ? t.quiz.correct : t.quiz.wrong}</strong>
            {!result && (
              <span lang={lang}>
                {" "}
                {reviewing ? pathway.correctOrder : `${pathway.tryAgain} `}
                <bdi>{pathway.order.map((index) => pathway.stops[index].name).join(" → ")}</bdi>
              </span>
            )}
          </p>
        )}
        {reviewing && result !== null ? (
          <div className="study-actions"><button ref={doneRef} type="button" className="study-primary" onClick={onBack}>{t.nav.lessons}</button></div>
        ) : answers.length > 0 && (
          <div className="study-actions">
            <button type="button" onClick={() => {
              if (reviewing) setReviewAnswers([]);
              else onProgress({ ...progress, answers: [] });
              onPrepare(pathwayQuizNarration(pathwayId, locale));
            }}>
              {t.quiz.retry}
            </button>
          </div>
        )}
      </article>
      <a className="study-source" href={pathway.sourceUrl} lang={lang}>
        {pathway.source}
      </a>
    </LearningPage>
  );
}
