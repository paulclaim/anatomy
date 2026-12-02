"use client";

import { BookOpen, RotateCcw } from "lucide-react";
import { useId } from "react";
import { getBodyMapCopy } from "../i18n/body-map";
import { getPathway, type PathwayId } from "../i18n/pathways";
import { getReviewCopy } from "../i18n/review";
import type { Organ } from "../i18n/merge";
import type { OrganId } from "../lib/anatomy-data";
import { pickDailyReviews, usePracticeReviews, type DailyReviewItem } from "../lib/practice-review";
import { useReviewDay, useStructureReviews } from "../lib/structure-review";
import { loadLessonProgress, loadRecentLesson } from "../lib/study-state";

export function LessonReview({ organs, locale, openModelLabel, viewLessonLabel, onStart, onReview, onExplore, onExploreMap, onOpenPathway }: {
  organs: Organ[];
  locale: string;
  openModelLabel: string;
  viewLessonLabel: string;
  onStart: (id: OrganId) => void;
  onReview: (item: DailyReviewItem) => void;
  onExplore: (id: OrganId) => void;
  onExploreMap: (id: OrganId) => void;
  onOpenPathway: (id: PathwayId) => void;
}) {
  const copy = getReviewCopy(locale);
  const bodyMapLabel = getBodyMapCopy(locale).title;
  const heading = useId();
  const today = useReviewDay();
  const structures = useStructureReviews();
  const practice = usePracticeReviews();
  const items: DailyReviewItem[] = [...structures.map((item) => ({ ...item, kind: "structure" as const })), ...practice];
  items.sort((a, b) => a.due - b.due);
  const due = pickDailyReviews(items, today);
  const recentLesson = today ? loadRecentLesson() : null;
  const resume = today ? organs.filter(({ id }) => {
    const progress = loadLessonProgress(id);
    return (progress.step > 0 || id === recentLesson) && progress.question < 2;
  }) : [];
  const resumed = resume.find(({ id }) => id === recentLesson) ?? resume[0];
  const date = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric" });

  const list = (entries: DailyReviewItem[], ready: boolean) => (
    <ul className="lesson-review-list">
      {entries.map((item) => {
        const organ = item.kind === "pathway" ? undefined : organs.find(({ id }) => id === (item.kind === "structure" ? item.organId : item.id));
        const spot = item.kind === "structure" ? organ?.hotspots.find(({ id }) => id === item.structureId) : undefined;
        const pathway = item.kind === "pathway" ? getPathway(item.id, locale) : undefined;
        const title = pathway?.title ?? spot?.label ?? organ?.name;
        if (!title) return null;
        const key = item.kind === "structure" ? `${item.organId}:${item.structureId}` : `${item.kind}:${item.id}`;
        const label = item.kind === "structure" ? `${copy.kinds.structure} · ${organ?.name}` : copy.kinds[item.kind];
        const [actionLabel, openNotebookItem] = item.kind === "structure"
          ? [openModelLabel, () => onExplore(item.organId)]
          : item.kind === "map"
            ? [bodyMapLabel, () => onExploreMap(item.id)]
            : [viewLessonLabel, () => onOpenPathway(item.id)];
        return (
          <li key={key}>
            <div><strong lang={pathway?.contentLang}>{title}</strong><small>{label}{!ready && item.due > today && ` · ${date.format(item.due)}`}</small></div>
            {ready ? <button type="button" className="review-practice" aria-label={`${copy.practice} · ${title}`}
              onClick={() => onReview(item)}>{copy.practice}</button>
              : <button type="button" aria-label={`${actionLabel} · ${title}`}
                onClick={openNotebookItem}>{actionLabel}</button>}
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
        <section aria-labelledby={`${heading}-today`}>
          <h2 id={`${heading}-today`}><RotateCcw size={19} aria-hidden />{copy.today}</h2>
          {due.length ? list(due, true) : <p>{copy.none}</p>}
        </section>
        <section aria-labelledby={`${heading}-notebook`}>
          <h2 id={`${heading}-notebook`}>{copy.notebook}</h2>
          {items.length ? list(items, false) : <p>{copy.schedule}</p>}
        </section>
      </div>
    </div>
  );
}
