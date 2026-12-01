"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CircleHelp, LocateFixed } from "lucide-react";
import { getBodyMapCopy } from "../i18n/body-map";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { LearningPage } from "./LearningPages";
import { OrganArt } from "./OrganArt";

const mapWidth = 260;
const mapHeight = 500;

const points = {
  heart: { side: "front", x: 151, y: 183 },
  brain: { side: "front", x: 115, y: 37 },
  lungs: { side: "front", x: 107, y: 155 },
  liver: { side: "front", x: 102, y: 221 },
  kidneys: { side: "back", x: 153, y: 219 },
  eyeball: { side: "front", x: 150, y: 65 },
  intestine: { side: "front", x: 128, y: 276 },
  pancreas: { side: "front", x: 151, y: 230 },
  skin: { side: "back", x: 53, y: 237 },
} as const satisfies Record<OrganId, { side: "front" | "back"; x: number; y: number }>;

const questions: readonly OrganId[] = ["heart", "kidneys", "brain", "intestine", "lungs", "skin", "eyeball", "pancreas", "liver"];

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
  const [question, setQuestion] = useState<number | null>(null);
  const [picked, setPicked] = useState<OrganId | null>(null);
  const quizActive = question !== null;
  const target = question === null ? null : questions[question];
  const correct = Boolean(target && picked === target);
  const entries = (Object.keys(points) as OrganId[]).filter((id) => points[id].side === side);
  const organ = organs[selected];
  const nextRef = useRef<HTMLButtonElement>(null);
  const completedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (correct) nextRef.current?.focus();
    if (quizActive && !target) completedRef.current?.focus();
  }, [correct, quizActive, target]);

  function chooseSide(next: typeof side) {
    setSide(next);
    if (!quizActive && points[selected].side !== next) setSelected(next === "front" ? "heart" : "kidneys");
  }

  function startQuiz() {
    setQuestion(0);
    setPicked(null);
    setSide("front");
  }

  return (
    <LearningPage title={text.title} className="body-map">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}><ArrowLeft className="study-arrow" size={16} aria-hidden />{t.nav.systems}</button>
        {quizActive ? <button type="button" onClick={() => {
          chooseSide(points[selected].side);
          setQuestion(null);
          setPicked(null);
        }}>{t.quiz.exit}</button>
          : <button type="button" className="study-primary" onClick={startQuiz}><CircleHelp size={16} aria-hidden />{text.quiz}</button>}
      </div>
      <div className="body-map-layout">
        <div className="study-sheet body-map-board">
          <div className="body-map-sides" role="group" aria-label={text.title}>
            <button type="button" aria-pressed={side === "front"} onClick={() => chooseSide("front")}>{text.front}</button>
            <button type="button" aria-pressed={side === "back"} onClick={() => chooseSide("back")}>{text.back}</button>
          </div>
          <div className="body-map-figure">
            <Image unoptimized loading="eager" src={`/anatomy/body-map/${side}.webp`} width={mapWidth} height={mapHeight} alt="" />
            {entries.map((id) => {
              const { x, y } = points[id];
              const number = questions.indexOf(id) + 1;
              return (
                <button key={id} type="button" className="body-marker"
                  aria-label={quizActive ? format(text.marker, { number: String(number) }) : organs[id].name}
                  aria-pressed={quizActive ? picked === id : selected === id}
                  disabled={quizActive && (!target || correct)}
                  data-result={quizActive && picked === id ? correct ? "correct" : "incorrect" : undefined}
                  style={{ left: `${x / mapWidth * 100}%`, top: `${y / mapHeight * 100}%` }}
                  onClick={() => quizActive ? setPicked(id) : setSelected(id)}>
                  <span>{number}</span>
                </button>
              );
            })}
          </div>
        </div>
        {quizActive ? (
          <article className="study-sheet body-map-detail body-map-quiz">
            <h2>{target ? text.quiz : t.quiz.done}</h2>
            {target && (
              <>
                <p className="course-quiz-progress">{format(t.quiz.progress, {
                  current: String(question + 1), total: String(questions.length),
                })}</p>
                <p>{format(text.prompt, { organ: organs[target].name })}</p>
                <p className="course-feedback" role="status">
                  {picked && (correct ? t.quiz.correct : text.tryAgain)}
                </p>
              </>
            )}
            <div className="study-actions">
              {correct && <button ref={nextRef} type="button" className="study-primary" onClick={() => {
                setQuestion(question + 1);
                setPicked(null);
              }}>{question + 1 === questions.length ? t.narration.finish : t.narration.next}</button>}
              {!target && <button ref={completedRef} type="button" className="study-primary" onClick={startQuiz}>{t.quiz.retry}</button>}
            </div>
          </article>
        ) : (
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
                    <span aria-hidden>{questions.indexOf(id) + 1}</span>{organs[id].name}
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
