"use client";

import { HelpCircle, ShieldCheck, Star, Volume2 } from "lucide-react";
import {
  getChildCare,
  getChildCareUi,
  habitsNarration,
  wonderNarration,
} from "../i18n/child-care";
import type { OrganId } from "../lib/anatomy-data";
import type { Narration } from "../lib/narration";

export type ChildCareCardProps = {
  organId: OrganId;
  organName: string;
  locale: string;
  canRead?: boolean;
  onRead?: (item: Narration) => void;
};

export type ChildOrganHighlightsProps = ChildCareCardProps & {
  reminder?: string;
};

export function ChildOrganHighlights({
  organId,
  organName,
  locale,
  canRead,
  onRead,
  reminder,
}: ChildOrganHighlightsProps) {
  const ui = getChildCareUi(locale);
  const care = getChildCare(locale, organId);
  const readable = (canRead ?? true) && Boolean(onRead);
  const reminderText = reminder?.trim() || care.habits[0];

  return (
    <section className="child-organ-highlights" aria-label={ui.wonderTitle} lang={ui.lang}>
      {onRead ? (
        <button
          type="button"
          className="child-wonder-trigger"
          disabled={!readable}
          onClick={() => onRead(wonderNarration(locale, organName, care))}
        >
          <span className="child-wonder-head">
            <span className="child-wonder-badge">
              <HelpCircle size={15} aria-hidden />
              <b>{ui.wonderTitle}</b>
            </span>
            <span className="child-wonder-listen">
              <Volume2 size={14} aria-hidden />
              {ui.readWonderLabel}
            </span>
          </span>
          <strong className="child-wonder-question">{care.wonderQ}</strong>
          <span className="child-wonder-answer">{care.wonderA}</span>
        </button>
      ) : (
        <div className="child-wonder-box">
          <div className="child-wonder-head">
            <span className="child-wonder-badge">
              <HelpCircle size={15} aria-hidden />
              <b>{ui.wonderTitle}</b>
            </span>
          </div>
          <strong className="child-wonder-question">{care.wonderQ}</strong>
          <p className="child-wonder-answer">{care.wonderA}</p>
        </div>
      )}

      <div className="child-reminder-note">
        <ShieldCheck size={16} aria-hidden />
        <p>
          <b>{ui.reminderTitle}</b>
          {reminderText}
        </p>
      </div>
    </section>
  );
}

export function ChildCareCard({
  organId,
  organName,
  locale,
  canRead,
  onRead,
}: ChildCareCardProps) {
  const ui = getChildCareUi(locale);
  const care = getChildCare(locale, organId);
  const readable = (canRead ?? true) && Boolean(onRead);

  return (
    <article className="child-care-card" lang={ui.lang}>
      <header>
        <div>
          <em>{ui.careKicker}</em>
          <h3>{ui.careTitle}</h3>
        </div>
        <ShieldCheck size={17} aria-hidden />
      </header>
      <div className="child-care-list" role="list">
        {care.habits.map((habit) => (
          <div className="child-care-item" role="listitem" key={habit}>
            <Star size={14} aria-hidden />
            <span>{habit}</span>
          </div>
        ))}
      </div>
      {onRead && (
        <button
          type="button"
          className="child-care-read"
          disabled={!readable}
          onClick={() => onRead(habitsNarration(locale, organName, care))}
        >
          <span>{ui.readHabitsLabel}</span>
          <Volume2 size={15} aria-hidden />
        </button>
      )}
    </article>
  );
}
