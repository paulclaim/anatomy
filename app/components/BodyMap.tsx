"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CircleHelp, LocateFixed, Volume2, ZoomIn } from "lucide-react";
import { bodyMapFeedbackNarration, bodyMapOrganNarration, bodyMapQuizNarration, getBodyMapCopy } from "../i18n/body-map";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { getLungAtlasCopy } from "../i18n/lung-atlas";
import { getReviewCopy } from "../i18n/review";
import { format, type UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import type { Narration } from "../lib/narration";
import { advanceBodyMapQuiz, bodyMapPoints, pickBodyMapMarker, startBodyMapQuiz, type BodyMapQuiz } from "../lib/body-map-quiz";
import { openBodyMapQuiz, saveBodyMapPractice, updateBodyMapQuiz, useBodyMapPractice, type BodyMapSide } from "../lib/body-map-progress";
import { recordPracticeAnswer } from "../lib/practice-review";
import { LearningPage } from "./LearningPages";
import { OrganArt } from "./OrganArt";

const mapWidth = 260;
const mapHeight = 500;

export function BodyMap({
  organs,
  locale,
  t,
  copy,
  selected,
  reviewId,
  canRead = true,
  childrenMode = false,
  onSelect,
  onBack,
  onExplore,
  onLesson,
  onOpenLungAtlas,
  onAutoRead,
  onRead,
}: {
  organs: Record<OrganId, Organ>;
  locale: string;
  t: UiDictionary;
  copy: LearningCopy;
  selected: OrganId;
  reviewId: OrganId | null;
  canRead?: boolean;
  childrenMode?: boolean;
  onSelect: (id: OrganId) => void;
  onBack: () => void;
  onExplore: (id: OrganId) => void;
  onLesson: (id: OrganId) => void;
  onOpenLungAtlas: () => void;
  onAutoRead?: (item: Narration) => void;
  onRead?: (item: Narration) => void;
}) {
  const text = getBodyMapCopy(locale);
  const atlas = getLungAtlasCopy(locale);
  const [reviewAttempt, setReviewAttempt] = useState<{ quiz: BodyMapQuiz; side: BodyMapSide } | null>(
    () => reviewId ? { quiz: startBodyMapQuiz([reviewId]), side: "front" } : null,
  );
  const practice = useBodyMapPractice();
  const { view, active, result } = practice;
  const attempt = reviewAttempt ?? (view === "browse" ? null : practice[view]);
  const quiz = attempt?.quiz;
  const side = attempt?.side ?? bodyMapPoints[selected].side;
  const target = quiz?.questions[quiz.index];
  const picked = quiz?.picked;
  const correct = Boolean(target && picked === target);
  const reviewFinished = Boolean(reviewAttempt && picked);
  const viewAction = { browse: active ? text.resume : text.quiz, active: text.pause, result: text.title }[view];
  const entries = (Object.keys(bodyMapPoints) as OrganId[]).filter((id) => bodyMapPoints[id].side === side);
  const organ = organs[selected];
  const promptRef = useRef<HTMLParagraphElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const completedRef = useRef<HTMLHeadingElement>(null);
  const lastPromptKeyRef = useRef<string | null>(null);
  const onAutoReadRef = useRef(onAutoRead);
  const organsRef = useRef(organs);

  useEffect(() => {
    onAutoReadRef.current = onAutoRead;
  }, [onAutoRead]);

  useEffect(() => {
    organsRef.current = organs;
  }, [organs]);

  useEffect(() => {
    if (correct || reviewFinished) nextRef.current?.focus();
    else if (target) promptRef.current?.focus();
    else if (view === "result") completedRef.current?.focus();
  }, [correct, reviewFinished, target, view]);

  const activeQuestionKey = quiz && target && !picked
    ? `${reviewAttempt ? "review" : "practice"}:${quiz.index}:${target}`
    : null;

  useEffect(() => {
    if (!activeQuestionKey || !target) {
      if (!quiz || !target) lastPromptKeyRef.current = null;
      return;
    }
    if (lastPromptKeyRef.current === activeQuestionKey) return;
    lastPromptKeyRef.current = activeQuestionKey;
    onAutoReadRef.current?.(bodyMapQuizNarration(organsRef.current[target], locale));
  }, [activeQuestionKey, target, quiz, locale]);

  function chooseSide(next: BodyMapSide) {
    if (reviewAttempt) {
      setReviewAttempt({ ...reviewAttempt, side: next });
      return;
    }
    if (view === "browse") {
      if (side !== next) onSelect(next === "front" ? "heart" : "kidneys");
      return;
    }
    saveBodyMapPractice((current) => {
      if (current.view === "browse") return current;
      const shown = current[current.view];
      return shown && shown.side !== next ? { ...current, [current.view]: { ...shown, side: next } } : current;
    });
  }

  function startQuiz(questions?: readonly OrganId[]) {
    saveBodyMapPractice((current) => openBodyMapQuiz(current, questions));
  }

  function selectBrowseOrgan(id: OrganId) {
    onSelect(id);
    onAutoRead?.(bodyMapOrganNarration(organs[id], locale, childrenMode));
  }

  function chooseMarker(id: OrganId) {
    if (!quiz) {
      selectBrowseOrgan(id);
      return;
    }
    if (!target || correct || reviewFinished) return;
    const isCorrect = id === target;
    if (reviewAttempt) {
      recordPracticeAnswer({ kind: "map", id: target }, isCorrect, true);
      setReviewAttempt({ quiz: pickBodyMapMarker(quiz, id), side: bodyMapPoints[target].side });
      onAutoRead?.(bodyMapFeedbackNarration(organs[target], locale, t, isCorrect, true));
    } else {
      if (picked === null && !isCorrect) recordPracticeAnswer({ kind: "map", id: target }, false, false);
      saveBodyMapPractice((current) => updateBodyMapQuiz(current, (attempt) => pickBodyMapMarker(attempt, id)));
      onAutoRead?.(bodyMapFeedbackNarration(organs[target], locale, t, isCorrect, false));
    }
  }

  return (
    <LearningPage title={text.title} className="body-map">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}><ArrowLeft className="study-arrow" size={16} aria-hidden />{reviewAttempt ? getReviewCopy(locale).today : t.nav.systems}</button>
        {!reviewAttempt && <button type="button" className={view === "browse" ? "study-primary" : undefined} onClick={() => {
          if (view === "browse") startQuiz();
          else saveBodyMapPractice((current) => ({ ...current, view: "browse" }));
        }}>
          {view === "browse" && <CircleHelp size={16} aria-hidden />}
          {viewAction}
        </button>}
        {!reviewAttempt && view === "browse" && result && (
          <button type="button" onClick={() => {
            saveBodyMapPractice((current) => current.result ? { ...current, view: "result" } : current);
          }}>{text.lastResult}</button>
        )}
      </div>
      <div className="body-map-layout">
        {quiz && (
          <article className="study-sheet body-map-detail body-map-quiz">
            {target ? (
              <>
                <h2>{text.quiz}</h2>
                <p className="course-quiz-progress">{format(t.quiz.progress, {
                  current: String(quiz.index + 1), total: String(quiz.questions.length),
                })}</p>
                <p ref={promptRef} tabIndex={-1}>{format(text.prompt, { organ: organs[target].name })}</p>
                <div className="study-actions">
                  <button type="button" disabled={!canRead || !onRead}
                    onClick={() => onRead?.(bodyMapQuizNarration(organs[target], locale))}>
                    <Volume2 size={16} aria-hidden />
                    {t.narration.readQuestion}
                  </button>
                </div>
                <p className="course-feedback" role="status">
                  {picked && (correct ? t.quiz.correct : reviewFinished
                    ? <><strong>{t.quiz.wrong}</strong> {format(t.quiz.answer, { label: organs[target].name })}</> : text.tryAgain)}
                </p>
                {(correct || reviewFinished) && (
                  <div className="study-actions">
                    <button ref={nextRef} type="button" className="study-primary" onClick={() => {
                      if (reviewAttempt) onBack();
                      else saveBodyMapPractice((current) => updateBodyMapQuiz(current, advanceBodyMapQuiz));
                    }}>{reviewAttempt ? t.nav.lessons : quiz.index + 1 === quiz.questions.length ? t.narration.finish : t.narration.next}</button>
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 ref={completedRef} tabIndex={-1}>{t.quiz.done}</h2>
                <p>{format(text.firstTryScore, {
                  score: String(quiz.questions.length - quiz.missed.length), total: String(quiz.questions.length),
                })}</p>
                {quiz.missed.length > 0 && (
                  <>
                    <h3 className="body-map-missed-heading">{text.missed}</h3>
                    <ul className="body-map-missed">
                      {quiz.missed.map((id) => <li key={id}>{organs[id].name}</li>)}
                    </ul>
                  </>
                )}
                <div className="study-actions">
                  {active ? (
                    <button type="button" className="study-primary" onClick={() => startQuiz()}>{text.resume}</button>
                  ) : (
                    <>
                      {quiz.missed.length > 0 && (
                        <button type="button" className="study-primary" onClick={() => startQuiz(quiz.missed)}>
                          {text.retryMissed}
                        </button>
                      )}
                      <button type="button" className={quiz.missed.length ? undefined : "study-primary"} onClick={() => startQuiz()}>
                        {text.retryAll}
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </article>
        )}
        <div className="study-sheet body-map-board">
          <div className="body-map-sides" role="group" aria-label={text.title}>
            <button type="button" aria-pressed={side === "front"} onClick={() => chooseSide("front")}>{text.front}</button>
            <button type="button" aria-pressed={side === "back"} onClick={() => chooseSide("back")}>{text.back}</button>
          </div>
          <div className="body-map-figure">
            <Image unoptimized loading="eager" src={`/anatomy/body-map/${side}.webp`} width={mapWidth} height={mapHeight} alt="" />
            {entries.map((id) => {
              const { x, y, number } = bodyMapPoints[id];
              return (
                <button key={id} type="button" className="body-marker"
                  aria-label={quiz ? format(text.marker, { number: String(number) }) : organs[id].name}
                  aria-pressed={quiz ? picked === id : selected === id}
                  disabled={Boolean(quiz && (!target || correct || reviewFinished))}
                  data-result={reviewFinished && id === target ? "correct" : quiz && picked === id ? correct ? "correct" : "incorrect" : undefined}
                  style={{ left: `${x / mapWidth * 100}%`, top: `${y / mapHeight * 100}%` }}
                  onClick={() => chooseMarker(id)}>
                  <span>{number}</span>
                </button>
              );
            })}
          </div>
        </div>
        {!quiz && (
          <article className="study-sheet body-map-detail">
            <div className="body-map-organ" aria-live="polite">
              <OrganArt organ={organ} asset="thumb" size={64} alt="" />
              <div><h2>{organ.name}</h2><p><LocateFixed size={16} aria-hidden />{organ.location}</p></div>
            </div>
            <div className="study-actions">
              <button type="button" disabled={!canRead || !onRead}
                onClick={() => onRead?.(bodyMapOrganNarration(organ, locale, childrenMode))}>
                <Volume2 size={16} aria-hidden />
                {t.narration.play}
              </button>
              {selected === "lungs" && <button type="button" className="study-primary" onClick={onOpenLungAtlas} lang={atlas.lang}>
                <ZoomIn size={17} aria-hidden />{atlas.title}
              </button>}
              <button type="button" onClick={() => onExplore(selected)}>{copy.openModel}</button>
              <button type="button" onClick={() => onLesson(selected)}>{t.nav.lessons}</button>
            </div>
            <ul className="body-map-index" aria-label={side === "front" ? text.front : text.back}>
              {entries.map((id) => (
                <li key={id}>
                  <button type="button" aria-pressed={selected === id} onClick={() => selectBrowseOrgan(id)}>
                    <span aria-hidden>{bodyMapPoints[id].number}</span>{organs[id].name}
                  </button>
                </li>
              ))}
            </ul>
          </article>
        )}
      </div>
    </LearningPage>
  );
}
