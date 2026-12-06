"use client";

import { ArrowLeft, ArrowRight, CircleHelp, Sparkles, Volume2 } from "lucide-react";
import type { ReactNode } from "react";
import { getExplorerPassportCopy } from "../i18n/explorer-passport";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { getViewerCopy } from "../i18n/viewer";
import { format, type UiDictionary } from "../i18n/types";
import { lessonNarration, lessonQuestions, lessonSteps, questionNarration, stepNarration } from "../lib/learning";
import type { Narration } from "../lib/narration";
import type { LessonProgress } from "../lib/study-state";
import { LearningPage } from "./LearningPages";
import { OrganArt } from "./OrganArt";

export type OrganActivityLink = {
  label: string;
  lang?: string;
  icon: ReactNode;
  onOpen: () => void;
};

export function GuidedLesson({ organ, organs, t, copy, locale, progress, onProgress, canRead, onAutoRead, onRead, onBack, onExplore, activity }: {
  organ: Organ;
  organs: Organ[];
  t: UiDictionary;
  copy: LearningCopy;
  locale: string;
  progress: LessonProgress;
  onProgress: (progress: LessonProgress) => void;
  canRead: boolean;
  onAutoRead: (item: Narration) => void;
  onRead: (item: Narration) => void;
  onBack: () => void;
  onExplore: () => void;
  activity?: OrganActivityLink;
}) {
  const steps = lessonSteps(organ, t, copy, locale);
  const questions = lessonQuestions(organ, organs, locale, copy);
  const passportCopy = getExplorerPassportCopy(locale);
  const { step: stepIndex, question: questionIndex, picked, score } = progress;
  const step = steps[stepIndex];
  const question = questions[questionIndex];
  const result = format(t.quiz.score, { score: String(score), total: String(questions.length) });

  const advance = (next: LessonProgress) => {
    onProgress(next);
    onAutoRead(lessonNarration(organ, organs, t, copy, locale, next));
  };

  return (
    <LearningPage title={organ.name} intro={copy.lessonsTitle} className="guided-lesson">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}><ArrowLeft className="study-arrow" size={16} aria-hidden />{copy.back}</button>
        <button type="button" onClick={onExplore}>{copy.openModel}</button>
        {activity && <button type="button" onClick={activity.onOpen} lang={activity.lang}>
          {activity.icon}{activity.label}
        </button>}
      </div>
      <ol className="course-progress">
        {steps.map(({ title }, index) => <li key={title} aria-current={stepIndex === index ? "step" : undefined}>{title}</li>)}
        <li aria-current={!step ? "step" : undefined}>{t.info.quiz}</li>
      </ol>
      {step ? (
        <article className="study-sheet course-step">
          <div className="course-picture">
            <OrganArt organ={organ} asset={step.image} alt={step.image === "section" ? getViewerCopy(locale).heartDiagram
              : step.image === "location" ? format(t.modal.bodyTitle, { organ: organ.name }) : ""} />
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
              {stepIndex > 0 && <button type="button" onClick={() => advance({ ...progress, step: stepIndex - 1 })}>{copy.previous}</button>}
              <button type="button" className="study-primary" onClick={() => advance({ ...progress, step: stepIndex + 1 })}>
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
                <button type="button" disabled={!canRead} onClick={() => onRead(questionNarration(organ, question, questionIndex))}>
                  <Volume2 size={17} aria-hidden />{t.narration.readQuestion}
                </button>
              </div>
              <ol className="course-options">
                {question.options.map((option, index) => (
                  <li key={question.optionIds[index]}><button type="button" disabled={picked !== null}
                    data-result={picked === null ? undefined : question.optionIds[index] === organ.id ? "correct" : question.optionIds[index] === picked ? "incorrect" : undefined}
                    onClick={() => advance({ ...progress, picked: question.optionIds[index], score: score + Number(question.optionIds[index] === organ.id) })}><span aria-hidden>{index + 1}</span>{option}</button></li>
                ))}
              </ol>
              {picked !== null && (
                <>
                  <p className="course-feedback" role="status">
                    <strong>{picked === organ.id ? t.quiz.correct : t.quiz.wrong}</strong> {question.explanation}
                  </p>
                  <div className="study-actions">
                    <button type="button" className="study-primary" onClick={() => advance({ ...progress, question: questionIndex + 1, picked: null })}>
                      {questionIndex + 1 === questions.length ? t.narration.finish : t.narration.next}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="explorer-celebration-card" lang={passportCopy.lang}>
                <div className="explorer-celebration-art">
                  <OrganArt organ={organ} asset="organ" alt="" size={96} />
                </div>
                <div className="explorer-celebration-copy">
                  <span className="explorer-celebration-badge">
                    <Sparkles size={15} aria-hidden />
                    {passportCopy.celebrationBadge}
                  </span>
                  <p className="explorer-celebration-title">
                    <strong>{format(passportCopy.celebrationTitle, { organ: organ.name })}</strong>
                  </p>
                  <p>{format(passportCopy.celebrationBody, { organ: organ.name })}</p>
                </div>
              </div>
              <h2>{t.quiz.done}</h2>
              <p className="course-score" role="status">{result}</p>
              <div className="study-actions">
                <button type="button" className="study-primary" onClick={() => advance({ ...progress, question: 0, picked: null, score: 0 })}>{t.quiz.retry}</button>
                <button type="button" onClick={onBack}>{copy.back}</button>
              </div>
            </>
          )}
        </article>
      )}
    </LearningPage>
  );
}
