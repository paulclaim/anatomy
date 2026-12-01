"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CircleHelp, LocateFixed } from "lucide-react";
import { getBodyMapCopy } from "../i18n/body-map";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { advanceBodyMapQuiz, bodyMapPoints, pickBodyMapMarker, startBodyMapQuiz, type BodyMapQuiz } from "../lib/body-map-quiz";
import { LearningPage } from "./LearningPages";
import { OrganArt } from "./OrganArt";

const mapWidth = 260;
const mapHeight = 500;

export function BodyMap({ organs, locale, t, copy, onBack, onExplore, onLesson }: {
  organs: Record<OrganId, Organ>;
  locale: string;
  t: UiDictionary;
  copy: LearningCopy;
  onBack: () => void;
  onExplore: (id: OrganId) => void;
  onLesson: (id: OrganId) => void;
}) {
  const text = getBodyMapCopy(locale);
  const [side, setSide] = useState<"front" | "back">("front");
  const [selected, setSelected] = useState<OrganId>("heart");
  const [quiz, setQuiz] = useState<BodyMapQuiz | null>(null);
  const target = quiz?.questions[quiz.index];
  const picked = quiz?.picked;
  const correct = Boolean(target && picked === target);
  const entries = (Object.keys(bodyMapPoints) as OrganId[]).filter((id) => bodyMapPoints[id].side === side);
  const organ = organs[selected];
  const promptRef = useRef<HTMLParagraphElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const completedRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (correct) nextRef.current?.focus();
    else if (target) promptRef.current?.focus();
    else completedRef.current?.focus();
  }, [correct, target]);

  function chooseSide(next: typeof side) {
    setSide(next);
    if (!quiz && bodyMapPoints[selected].side !== next) setSelected(next === "front" ? "heart" : "kidneys");
  }

  function startQuiz(questions?: readonly OrganId[]) {
    setQuiz(startBodyMapQuiz(questions));
    setSide("front");
  }

  return (
    <LearningPage title={text.title} className="body-map">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}><ArrowLeft className="study-arrow" size={16} aria-hidden />{t.nav.systems}</button>
        <button type="button" className={quiz ? undefined : "study-primary"} onClick={() => {
          if (quiz) {
            setSide(bodyMapPoints[selected].side);
            setQuiz(null);
          } else startQuiz();
        }}>
          {quiz ? t.quiz.exit : <><CircleHelp size={16} aria-hidden />{text.quiz}</>}
        </button>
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
                <p className="course-feedback" role="status">
                  {picked && (correct ? t.quiz.correct : text.tryAgain)}
                </p>
                {correct && (
                  <div className="study-actions">
                    <button ref={nextRef} type="button" className="study-primary" onClick={() => {
                      setQuiz((current) => current && advanceBodyMapQuiz(current));
                    }}>{quiz.index + 1 === quiz.questions.length ? t.narration.finish : t.narration.next}</button>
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
                  {quiz.missed.length > 0 && (
                    <button type="button" className="study-primary" onClick={() => startQuiz(quiz.missed)}>
                      {text.retryMissed}
                    </button>
                  )}
                  <button type="button" className={quiz.missed.length ? undefined : "study-primary"} onClick={() => startQuiz()}>
                    {text.retryAll}
                  </button>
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
                  disabled={Boolean(quiz && (!target || correct))}
                  data-result={quiz && picked === id ? correct ? "correct" : "incorrect" : undefined}
                  style={{ left: `${x / mapWidth * 100}%`, top: `${y / mapHeight * 100}%` }}
                  onClick={() => {
                    if (quiz) setQuiz((current) => current && pickBodyMapMarker(current, id));
                    else setSelected(id);
                  }}>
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
              <button type="button" onClick={() => onExplore(selected)}>{copy.openModel}</button>
              <button type="button" onClick={() => onLesson(selected)}>{t.nav.lessons}</button>
            </div>
            <ul className="body-map-index" aria-label={side === "front" ? text.front : text.back}>
              {entries.map((id) => (
                <li key={id}>
                  <button type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>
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
