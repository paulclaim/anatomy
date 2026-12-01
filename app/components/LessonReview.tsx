"use client";

import { BookOpen, RotateCcw } from "lucide-react";
import { getReviewCopy } from "../i18n/review";
import type { Organ } from "../i18n/merge";
import type { OrganId } from "../lib/anatomy-data";
import { useReviewDay, useStructureReviews, type ReviewItem } from "../lib/structure-review";
import { loadLessonProgress, loadRecentLesson } from "../lib/study-state";

export function LessonReview({ organs, locale, openModelLabel, onStart, onReview, onExplore }: {
  organs: Organ[];
  locale: string;
  openModelLabel: string;
  onStart: (id: OrganId) => void;
  onReview: (item: ReviewItem) => void;
  onExplore: (id: OrganId) => void;
}) {
  const copy = getReviewCopy(locale);
  const today = useReviewDay();
  const items = useStructureReviews();
  const due = items.filter((item) => item.due <= today);
  const recentLesson = today ? loadRecentLesson() : null;
  const resume = today ? organs.filter(({ id }) => {
    const progress = loadLessonProgress(id);
    return (progress.step > 0 || id === recentLesson) && progress.question < 2;
  }) : [];
  const resumed = resume.find(({ id }) => id === recentLesson) ?? resume[0];
  const date = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric" });

  const list = (entries: ReviewItem[], ready: boolean) => (
    <ul className="lesson-review-list">
      {entries.map((item) => {
        const organ = organs.find(({ id }) => id === item.organId);
        const spot = organ?.hotspots.find(({ id }) => id === item.structureId);
        if (!organ || !spot) return null;
        return (
          <li key={`${item.organId}:${item.structureId}`}>
            <div><strong>{spot.label}</strong><small>{organ.name}{!ready && item.due > today && ` · ${date.format(item.due)}`}</small></div>
            <button type="button" aria-label={`${ready ? copy.practice : openModelLabel} · ${spot.label}`}
              onClick={() => ready ? onReview(item) : onExplore(item.organId)}>
              {ready ? copy.practice : openModelLabel}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="lesson-review">
      {resumed && (
        <button className="review-resume" type="button" onClick={() => onStart(resumed.id)}>
          <BookOpen size={19} aria-hidden /><span>{copy.resume} <strong>{resumed.name}</strong></span>
        </button>
      )}
      <div className="study-sheet lesson-review-sheet">
        <section>
          <h2><RotateCcw size={19} aria-hidden />{copy.today}</h2>
          {due.length ? list(due, true) : <p>{copy.none}</p>}
        </section>
        <section>
          <h2>{copy.notebook}</h2>
          {items.length ? list(items, false) : <p>{copy.schedule}</p>}
        </section>
      </div>
    </div>
  );
}
