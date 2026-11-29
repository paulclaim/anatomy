"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, CircleHelp, Volume2 } from "lucide-react";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import { lessonQuestions, lessonSteps, stepNarration } from "../lib/learning";
import type { Narration } from "../lib/narration";
import { LearningPage } from "./LearningPages";
import { OrganArt } from "./OrganArt";

export function GuidedLesson({ organ, organs, t, copy, locale, canRead, onAutoRead, onRead, onBack, onExplore }: {
  organ: Organ;
  organs: Organ[];
  t: UiDictionary;
  copy: LearningCopy;
  locale: string;
  canRead: boolean;
  onAutoRead: (item: Narration) => void;
  onRead: (item: Narration) => void;
  onBack: () => void;
  onExplore: () => void;
}) {
  const steps = lessonSteps(organ, t, copy, locale);
  const questions = lessonQuestions(organ, organs, locale, copy);
  const [stepIndex, setStepIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const step = steps[stepIndex];
  const question = questions[questionIndex];
  const result = format(t.quiz.score, { score: String(score), total: String(questions.length) });

  const readQuestion = (index: number): Narration => {
    const item = questions[index];
    return {
      id: `lesson:${organ.id}:quiz:${index}`,
      kind: "quiz",
      title: item.prompt,
      text: `${item.prompt} ${item.options.map((option, position) => `${position + 1}: ${option}`).join(". ")}`,
    };
  };

  const goToStep = (index: number) => {
    setStepIndex(index);
    if (index < steps.length) onAutoRead(stepNarration(organ, steps[index], index));
    else onAutoRead(readQuestion(0));
  };

  const answer = (option: string) => {
    if (picked !== null) return;
    const correct = option === question.correct;
    const label = correct ? t.quiz.correct : t.quiz.wrong;
    setPicked(option);
    if (correct) setScore((value) => value + 1);
    onAutoRead({
      id: `lesson:${organ.id}:answer:${questionIndex}`, kind: "feedback",
      title: label, text: `${label}。 ${question.explanation}`,
    });
  };

  const nextQuestion = () => {
    const next = questionIndex + 1;
    setQuestionIndex(next);
    setPicked(null);
    if (next < questions.length) onAutoRead(readQuestion(next));
    else onAutoRead({
      id: `lesson:${organ.id}:result`, kind: "summary",
      title: t.quiz.done, text: `${t.quiz.done}。 ${result}`,
    });
  };

  const retry = () => {
    setQuestionIndex(0);
    setPicked(null);
    setScore(0);
    onAutoRead(readQuestion(0));
  };

  return (
    <LearningPage title={organ.name} intro={copy.lessonsTitle} className="guided-lesson">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}><ArrowLeft className="study-arrow" size={16} aria-hidden />{copy.back}</button>
        <button type="button" onClick={onExplore}>{copy.openModel}</button>
      </div>
      <ol className="course-progress">
        {steps.map(({ title }, index) => <li key={title} aria-current={stepIndex === index ? "step" : undefined}>{title}</li>)}
        <li aria-current={!step ? "step" : undefined}>{t.info.quiz}</li>
      </ol>
      {step ? (
        <article className="study-sheet course-step">
          <div className="course-picture">
            <OrganArt organ={organ} asset={step.image} alt={step.image === "location" ? format(t.modal.bodyTitle, { organ: organ.name }) : ""} />
          </div>
          <div className="course-copy">
            <h2>{step.title}</h2>
            {step.text && <p>{step.text}</p>}
            {step.parts && (
              <dl className="course-parts">
                {step.parts.map((part) => (
                  <div key={part.id}><dt>{part.label}</dt><dd>{part.childDetail ?? part.detail}</dd></div>
                ))}
              </dl>
            )}
            <div className="study-actions">
              <button type="button" disabled={!canRead} onClick={() => onRead(stepNarration(organ, step, stepIndex))}>
                <Volume2 size={17} aria-hidden />{t.narration.play}
              </button>
            </div>
            <div className="study-actions course-forward">
              {stepIndex > 0 && <button type="button" onClick={() => goToStep(stepIndex - 1)}>{copy.previous}</button>}
              <button type="button" className="study-primary" onClick={() => goToStep(stepIndex + 1)}>
                {stepIndex + 1 === steps.length ? copy.startQuiz : copy.nextStep}<ArrowRight className="study-arrow" size={17} aria-hidden />
              </button>
            </div>
          </div>
        </article>
      ) : (
        <article className="study-sheet course-quiz">
          {question ? (
            <>
              <p className="course-quiz-progress" role="status"><CircleHelp size={18} aria-hidden />
                {format(t.quiz.progress, { current: String(questionIndex + 1), total: String(questions.length) })}
              </p>
              <h2>{question.prompt}</h2>
              <div className="study-actions">
                <button type="button" disabled={!canRead} onClick={() => onRead(readQuestion(questionIndex))}>
                  <Volume2 size={17} aria-hidden />{t.narration.readQuestion}
                </button>
              </div>
              <ol className="course-options">
                {question.options.map((option, index) => (
                  <li key={option}><button type="button" disabled={picked !== null}
                    data-result={picked === null ? undefined : option === question.correct ? "correct" : option === picked ? "incorrect" : undefined}
                    onClick={() => answer(option)}><span aria-hidden>{index + 1}</span>{option}</button></li>
                ))}
              </ol>
              {picked !== null && (
                <>
                  <p className="course-feedback" role="status">
                    <strong>{picked === question.correct ? t.quiz.correct : t.quiz.wrong}</strong> {question.explanation}
                  </p>
                  <div className="study-actions">
                    <button type="button" className="study-primary" onClick={nextQuestion}>
                      {questionIndex + 1 === questions.length ? t.narration.finish : t.narration.next}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <h2>{t.quiz.done}</h2>
              <p className="course-score" role="status">{result}</p>
              <div className="study-actions">
                <button type="button" className="study-primary" onClick={retry}>{t.quiz.retry}</button>
                <button type="button" onClick={onBack}>{copy.back}</button>
              </div>
            </>
          )}
        </article>
      )}
    </LearningPage>
  );
}
