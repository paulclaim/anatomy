"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Volume2, X } from "lucide-react";
import type { Hotspot, Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import type { ViewerCopy } from "../i18n/viewer";
import { recordStructureAnswer } from "../lib/structure-review";
import type { Narration } from "../lib/narration";
import { HeartDiagram, type MarkedAnswer } from "./HeartDiagram";
import { ModalDialog } from "./ModalDialog";

export type QuizPresentation = "model" | "diagram" | "descriptions";

/** Fisher–Yates. The quiz asks for every structure once, in a fresh order. */
function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

type PickRef = { current: (hotspot: Hotspot) => void };

/**
 * The labelling quiz. Owns its own round state and is mounted with a `key` per
 * organ, so switching specimens restarts it without a resetting effect.
 */
export function StructureQuiz({
  organ, reviewId, t, copy, presentation, keyboardHint, modelHintId, focusModel, pickRef, flash, screenY, childrenMode = false, onExit, onNarrate, onRead,
}: {
  organ: Organ;
  reviewId: string | null;
  copy: ViewerCopy;
  presentation: QuizPresentation;
  keyboardHint: string;
  modelHintId: string;
  focusModel: () => void;
  t: UiDictionary;
  pickRef: PickRef;
  flash: (id: string, correct: boolean) => void;
  screenY: (id: string) => number | null;
  childrenMode?: boolean;
  onExit: () => void;
  onNarrate: (content: Narration) => void;
  onRead: (content: Narration) => void;
}) {
  const [seed, setSeed] = useState(0);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState<(MarkedAnswer & { correct: boolean; picked: string; target: string; detail?: string; atTop: boolean }) | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const answerLocked = useRef(false);
  const promptRef = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const hotspots = organ.hotspots;
  const surfaceHotspots = hotspots.filter((spot) => spot.position !== undefined);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const order = useMemo(() => reviewId ? hotspots.filter((spot) => spot.id === reviewId) : shuffle(hotspots), [hotspots, reviewId, seed]);
  const target = order[step];
  const finished = step >= order.length;
  const hint = presentation === "model" ? keyboardHint : presentation === "diagram" ? copy.diagramHint : copy.descriptionHint;
  const answerTemplate = presentation === "model" ? t.quiz.answer : copy.correctAnswer;
  const spotText = useCallback(
    (spot: Hotspot) => (childrenMode && spot.childDetail ? spot.childDetail : spot.detail),
    [childrenMode],
  );
  const choices = useMemo(() => {
    if (!target || presentation !== "descriptions") return [];
    const targetText = spotText(target);
    const distractors = hotspots
      .filter((spot) => spotText(spot) !== targetText)
      .filter((spot, index, items) => items.findIndex((item) => spotText(item) === spotText(spot)) === index)
      .slice(0, 2);
    return shuffle([target, ...distractors]);
  }, [target, presentation, hotspots, spotText]);
  const question = useMemo<Narration | null>(() => target ? ({
    id: `quiz:${target.id}`, kind: "quiz", title: `${t.quiz.find} ${target.label}`,
    text: [`${t.quiz.find} ${target.label}`, hint, ...choices.map((spot) => spotText(spot))].join(". "),
  }) : null, [target, t, hint, choices, spotText]);

  useEffect(() => {
    if (answer) {
      const correctText = answer.detail
        ? `${t.quiz.correct}. ${answer.target}. ${answer.detail}`
        : `${t.quiz.correct}. ${answer.target}`;
      onNarrate({
        id: `feedback:${step}`, kind: "feedback", title: answer.correct ? t.quiz.correct : t.quiz.wrong,
        text: answer.correct ? correctText
          : `${t.quiz.wrong}. ${format(t.quiz.reveal, { label: answer.picked })}. ${format(answerTemplate, { label: answer.target })}`,
      });
    } else if (question) onNarrate(question);
    else if (finished) onNarrate({
      id: "quiz:summary", kind: "summary", title: t.quiz.done,
      text: `${t.quiz.done}. ${format(t.quiz.score, { score: String(score), total: String(order.length) })}`,
    });
  }, [answer, question, finished, step, score, order.length, t, onNarrate, answerTemplate]);

  // Refreshed after every render so the viewer's long-lived callback always
  // sees the current question. Writing a ref in an effect is safe; writing one
  // during render is not.
  useEffect(() => {
    pickRef.current = (hotspot) => {
      if (!target || answerLocked.current) return;
      answerLocked.current = true;
      const correct = hotspot.id === target.id;
      recordStructureAnswer(organ.id, target.id, correct, reviewId !== null);
      if (presentation === "model") {
        flash(hotspot.id, correct);
        if (!correct) flash(target.id, true);
      }
      const revealed = presentation === "model" ? screenY(target.id) : null;
      const detail = correct && childrenMode && presentation !== "descriptions" && target.childDetail
        ? target.childDetail
        : undefined;
      setAnswer({ correct, pickedId: hotspot.id, targetId: target.id,
        picked: hotspot.label, target: target.label, detail, atTop: (revealed ?? 0) > 0.55 });
      setResults((list) => [...list, correct]);
      if (correct) setScore((value) => value + 1);
    };
    return () => { pickRef.current = () => {}; };
  });

  useEffect(() => {
    if (finished) return;
    const frame = window.requestAnimationFrame(() => {
      if (answer) nextButton.current?.focus({ preventScroll: true });
      else if (presentation === "model") focusModel();
      else promptRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [answer, finished, focusModel, presentation, seed, step]);

  const retry = () => {
    answerLocked.current = false;
    setStep(0);
    setScore(0);
    setAnswer(null);
    setResults([]);
    setSeed((value) => value + 1);
  };

  const summary = (
    <>
      <p>{format(t.quiz.score, { score: String(score), total: String(order.length) })}</p>
      <div className="quiz-summary-actions">
        <button type="button" className="lesson-button" onClick={retry}>{t.quiz.retry}</button>
        <button type="button" onClick={onExit}>{t.quiz.exit}</button>
      </div>
    </>
  );

  return (
    <>
      {target && (
        <div className="quiz-bar" role="status" aria-live="polite">
          <div className="quiz-prompt" ref={promptRef} tabIndex={-1}>
            <em>{t.quiz.find}</em>
            <strong>{target.label}</strong>
          </div>
          <div className="quiz-meta">
            <span className="quiz-progress">{format(t.quiz.progress, { current: String(step + 1), total: String(order.length) })}</span>
            <ol className="quiz-pips" aria-hidden>
              {order.map((hotspot, index) => (
                <li
                  key={hotspot.id}
                  className={index < results.length ? (results[index] ? "ok" : "no") : index === step ? "now" : ""}
                />
              ))}
            </ol>
            <small id={presentation === "model" ? modelHintId : undefined}>{hint}</small>
          </div>
          {question && <button type="button" onClick={() => onRead(question)} aria-label={t.narration.readQuestion}><Volume2 size={16} /></button>}
          <button type="button" onClick={onExit} aria-label={t.quiz.exit}><X size={16} /></button>
        </div>
      )}

      {target && presentation === "model" && (
        <div className="quiz-model-choices" role="group" aria-label={t.viewer.structures} aria-describedby={modelHintId}>
          {surfaceHotspots.map((spot, index) => (
            <button key={spot.id} type="button" disabled={Boolean(answer)}
              data-result={spot.id === answer?.targetId ? "correct" : spot.id === answer?.pickedId ? "incorrect" : undefined}
              onClick={() => pickRef.current(spot)}>{index + 1}</button>
          ))}
        </div>
      )}

      {target && presentation === "diagram" && (
        <HeartDiagram organ={organ} title={copy.heartDiagram} quiz answer={answer} onPick={(spot) => pickRef.current(spot)} />
      )}
      {target && presentation === "descriptions" && (
        <ol className="course-options quiz-description-options">
          {choices.map((spot, index) => (
            <li key={spot.id}>
              <button type="button" disabled={Boolean(answer)}
                data-result={spot.id === answer?.targetId ? "correct" : spot.id === answer?.pickedId ? "incorrect" : undefined}
                onClick={() => pickRef.current(spot)}><span aria-hidden>{index + 1}</span>{spotText(spot)}</button>
            </li>
          ))}
        </ol>
      )}

      {answer && (
        <div className={`quiz-answer ${answer.correct ? "ok" : "no"} ${answer.atTop ? "at-top" : ""}`} role="status" aria-live="assertive">
          <span className="quiz-answer-icon">{answer.correct ? <Check size={22} /> : <X size={22} />}</span>
          <div>
            <strong>{answer.correct ? t.quiz.correct : t.quiz.wrong}</strong>
            {answer.correct ? (
              <>
                <span>{answer.target}</span>
                {answer.detail && <span className="quiz-answer-hint">{answer.detail}</span>}
              </>
            ) : (
              <>
                <span>{format(t.quiz.reveal, { label: answer.picked })}</span>
                <span className="quiz-answer-hint">{format(answerTemplate, { label: answer.target })}</span>
              </>
            )}
          </div>
          <button ref={nextButton} className="quiz-next" type="button" onClick={() => {
            if (reviewId) {
              onExit();
              return;
            }
            answerLocked.current = false;
            setAnswer(null);
            setStep((value) => value + 1);
          }}>{reviewId ? t.nav.lessons : step + 1 === order.length ? t.narration.finish : t.narration.next}</button>
        </div>
      )}

      {finished && (presentation === "model" ? (
        <ModalDialog title={t.quiz.done} closeLabel={t.modal.close} className="quiz-summary-modal" onClose={onExit}>
          <div className="quiz-summary">{summary}</div>
        </ModalDialog>
      ) : (
        <div className="quiz-summary">
          <h2>{t.quiz.done}</h2>
          <div role="status">{summary}</div>
        </div>
      ))}
    </>
  );
}
