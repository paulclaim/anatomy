"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { ArrowRight, BookOpen, Check, Search } from "lucide-react";
import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import type { LessonProgress } from "../lib/study-state";
import { format, type UiDictionary } from "../i18n/types";
import type { Narration } from "../lib/narration";
import type { OrganId } from "../lib/anatomy-data";
import type { LibraryFocus } from "../lib/study-state";
import { groupBySystem, matchesLibrary } from "../lib/learning";
import { noteLimit, notesStorageKey, readNotes, type Notes } from "../lib/notes";
import { ChildOrganHighlights } from "./ChildCareCards";
import { OrganArt } from "./OrganArt";

function firstSentence(text: string): string {
  const match = text.match(/^.+?[。.!?！？]/);
  return match ? match[0] : text;
}

export function LearningPage({ title, intro, children, headingLang, className = "" }: {
  title: string;
  intro?: string;
  headingLang?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const heading = useId();
  return (
    <section className={`study-page ${className}`} aria-labelledby={heading}>
      <header className="study-page-header">
        <h1 id={heading} lang={headingLang}>{title}</h1>
        {intro && <p>{intro}</p>}
      </header>
      {children}
    </section>
  );
}

type BaseProps = { organs: Organ[]; t: UiDictionary; copy: LearningCopy };

export function SystemsPage({ organs, t, copy, childrenMode = false, onExplore, onLesson, children }: BaseProps & {
  childrenMode?: boolean;
  onExplore: (id: OrganId) => void;
  onLesson: (id: OrganId) => void;
  children: React.ReactNode;
}) {
  return (
    <LearningPage title={t.nav.systems} intro={copy.systemsIntro}>
      {children}
      <div className="system-groups">
        {[...groupBySystem(organs)].map(([name, members]) => (
          <section className="system-group" key={name}>
            <h2>{name}</h2>
            <ul>
              {members.map((organ) => {
                const summary = childrenMode && organ.childDescription
                  ? firstSentence(organ.childDescription)
                  : organ.function;
                return (
                  <li key={organ.id}>
                    <div className="study-organ-info">
                      <OrganArt organ={organ} asset="thumb" alt="" size={50} />
                      <div><h3>{organ.name}</h3><p>{summary}</p></div>
                    </div>
                    <div className="study-actions">
                      <button type="button" onClick={() => onExplore(organ.id)}>{copy.openModel}</button>
                      <button type="button" onClick={() => onLesson(organ.id)}>{t.nav.lessons}</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </LearningPage>
  );
}

export function LessonCatalog({ organs, t, copy, progressByOrgan, onStart, children }: BaseProps & {
  progressByOrgan?: Partial<Record<OrganId, LessonProgress>>;
  onStart: (id: OrganId) => void;
  children: React.ReactNode;
}) {
  return (
    <LearningPage title={copy.lessonsTitle} intro={copy.lessonsIntro}>
      {children}
      <ul className="course-list">
        {organs.map((organ) => {
          const progress = progressByOrgan?.[organ.id];
          const done = progress && progress.question >= 2;
          const started = progress && !done && (progress.step > 0 || progress.question > 0 || progress.picked !== null);
          const status = done
            ? `${copy.pathwayCompleted} · ${format(t.quiz.score, { score: String(progress.score), total: "2" })}`
            : started ? copy.resumePathway : null;
          return (
            <li key={organ.id}>
              <button type="button" aria-label={`${organ.name} · ${status ?? copy.startLesson}`} onClick={() => onStart(organ.id)}>
                <OrganArt organ={organ} asset="thumb" alt="" size={70} />
                <span>
                  <strong>{organ.name}</strong>
                  <small>{organ.system}</small>
                  {status && <small className={done ? "course-status completed" : "course-status"}>{status}</small>}
                </span>
                <ArrowRight className="study-arrow" size={18} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </LearningPage>
  );
}

export function LibraryPage({ organs, t, copy, locale, selected, focus, childrenMode = false, canRead, onRead, onSelect, onExplore, onLesson, onNote }: BaseProps & {
  locale: string;
  selected: OrganId;
  focus: LibraryFocus;
  childrenMode?: boolean;
  canRead?: boolean;
  onRead?: (item: Narration) => void;
  onSelect: (id: OrganId) => void;
  onExplore: (id: OrganId) => void;
  onLesson: (id: OrganId) => void;
  onNote: (id: OrganId) => void;
}) {
  const [query, setQuery] = useState("");
  const [system, setSystem] = useState("");
  const groups = useMemo(() => groupBySystem(organs), [organs]);
  const results = (system ? groups.get(system) ?? [] : organs).filter((organ) => matchesLibrary(organ, query, locale));
  const entry = results.find((organ) => organ.id === selected) ?? results[0];
  const kidFriendly = Boolean(childrenMode && entry?.childDescription);

  return (
    <LearningPage title={t.nav.library} intro={copy.libraryIntro}>
      <div className="library-filters">
        <label className="library-search">
          <Search size={18} aria-hidden />
          <input type="search" aria-label={copy.search} placeholder={copy.search} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <select aria-label={t.nav.systems} value={system} onChange={(event) => setSystem(event.target.value)}>
          <option value="">{copy.allSystems}</option>
          {[...groups.keys()].map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      {entry ? (
        <div className="study-split">
          <ul className="study-index" aria-label={t.library.title}>
            {results.map((organ) => (
              <li key={organ.id}>
                <button type="button" aria-pressed={entry.id === organ.id} onClick={() => onSelect(organ.id)}>
                  <OrganArt organ={organ} asset="thumb" alt="" size={43} />
                  <span><strong>{organ.name}</strong><small>{organ.system}</small></span>
                </button>
              </li>
            ))}
          </ul>
          <article key={entry.id} className="study-sheet library-entry">
            <div className="library-entry-head">
              <div><h2>{entry.name}</h2><p>{entry.system} · <bdi>{entry.scientificName}</bdi></p></div>
              <OrganArt organ={entry} asset="thumb" alt="" size={86} />
            </div>
            <p>{kidFriendly ? entry.childDescription : entry.description}</p>
            <dl className="library-facts">
              <div><dt>{t.info.location}</dt><dd>{entry.location}</dd></div>
              <div><dt>{t.info.function}</dt><dd>{entry.function}</dd></div>
              <div><dt>{t.cards.microscopic}</dt><dd>{entry.tissue}</dd></div>
            </dl>
            {kidFriendly && (
              <ChildOrganHighlights
                organId={entry.id}
                organName={entry.name}
                locale={locale}
                canRead={canRead}
                onRead={onRead}
              />
            )}
            <details open={focus === null}>
              <summary>{t.viewer.structures}</summary>
              <dl className="library-parts">
                {entry.hotspots.map((part) => (
                  <div key={part.id}>
                    <dt>{part.label}</dt>
                    <dd>{(kidFriendly && part.childDetail) ? part.childDetail : part.detail} <small><bdi>{part.ta}</bdi></small></dd>
                  </div>
                ))}
              </dl>
            </details>
            <details open={focus === "tissue"}>
              <summary>{t.cards.microscopic}</summary>
              <figure className="library-tissue">
                <OrganArt organ={entry} asset="microscopic" alt={entry.tissue} />
                <figcaption>{entry.tissue}</figcaption>
              </figure>
            </details>
            <details open={!kidFriendly && focus === "conditions"}>
              <summary>{t.cards.commonConditions}</summary>
              <ul>{entry.conditions.map((condition) => <li key={condition}>{condition}</li>)}</ul>
            </details>
            <div className="study-actions">
              <button className="study-primary" type="button" onClick={() => onExplore(entry.id)}>{copy.openModel}</button>
              <button type="button" onClick={() => onLesson(entry.id)}>{t.info.viewLesson}</button>
              <button type="button" onClick={() => onNote(entry.id)}>{t.nav.notes}</button>
            </div>
          </article>
        </div>
      ) : <p className="study-empty" role="status">{copy.noResults}</p>}
    </LearningPage>
  );
}

const NOTES_EVENT = "anatomy-notes-updated";
const noteDraftKey = (id: OrganId) => `anatomy-note-draft-v1:${id}`;

function getNoteDraft(id: OrganId) {
  try { return sessionStorage.getItem(noteDraftKey(id)); }
  catch { return null; }
}
function getStoredNotes() {
  try { return localStorage.getItem(notesStorageKey); }
  catch { return null; }
}

function subscribeToNotes(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === notesStorageKey || event.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(NOTES_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(NOTES_EVENT, callback);
  };
}

export function NotesPage({ organs, selected, onSelect, t, copy }: BaseProps & {
  selected: OrganId;
  onSelect: (id: OrganId) => void;
}) {
  const noteInput = useId();
  const raw = useSyncExternalStore(subscribeToNotes, getStoredNotes, () => null);
  const saved = useMemo(() => readNotes(raw), [raw]);
  const cachedDraft = useSyncExternalStore(subscribeToNotes, () => getNoteDraft(selected), () => null);
  const [drafts, setDrafts] = useState<Notes>({});
  const [failed, setFailed] = useState<OrganId | null>(null);
  const [lastSaved, setLastSaved] = useState<OrganId | null>(null);
  const current = organs.find((organ) => organ.id === selected)!;
  const note = drafts[selected] ?? cachedDraft ?? saved[selected] ?? "";
  const changed = note !== (saved[selected] ?? "");
  const status = failed === selected ? copy.storageError : changed ? copy.unsaved : saved[selected] || lastSaved === selected ? copy.saved : "";

  const save = () => {
    try {
      const next = readNotes(localStorage.getItem(notesStorageKey));
      if (note.trim()) next[selected] = note;
      else delete next[selected];
      localStorage.setItem(notesStorageKey, JSON.stringify(next));
      try { sessionStorage.removeItem(noteDraftKey(selected)); }
      catch { /* Saving the final note does not depend on draft storage. */ }
      window.dispatchEvent(new Event(NOTES_EVENT));
      setDrafts((previous) => {
        const nextDrafts = { ...previous };
        delete nextDrafts[selected];
        return nextDrafts;
      });
      setFailed(null);
      setLastSaved(selected);
    } catch { setFailed(selected); }
  };

  return (
    <LearningPage title={t.nav.notes} intro={copy.notesIntro}>
      <div className="study-split">
        <ul className="study-index" aria-label={t.library.title}>
          {organs.map((organ) => (
            <li key={organ.id}>
              <button type="button" aria-pressed={selected === organ.id} onClick={() => onSelect(organ.id)}>
                <BookOpen size={18} aria-hidden />
                <strong>{organ.name}</strong>
                {saved[organ.id] && <small className="note-saved-label"><Check size={14} aria-hidden />{copy.saved}</small>}
              </button>
            </li>
          ))}
        </ul>
        <form className="study-sheet note-sheet" onSubmit={(event) => { event.preventDefault(); save(); }}>
          <h2>{current.name}</h2>
          <div className="note-field">
            <label htmlFor={noteInput}>{copy.note}</label>
            <textarea id={noteInput} value={note} placeholder={copy.noteHint} maxLength={noteLimit} onChange={(event) => {
              const value = event.target.value;
              setDrafts((previous) => ({ ...previous, [selected]: value }));
              try {
                if (value === (saved[selected] ?? "")) sessionStorage.removeItem(noteDraftKey(selected));
                else sessionStorage.setItem(noteDraftKey(selected), value);
                window.dispatchEvent(new Event(NOTES_EVENT));
                setFailed(null);
              } catch { setFailed(selected); }
            }} />
          </div>
          <div className="study-actions">
            <button type="submit" className="study-primary" disabled={!changed}>{copy.save}</button>
            <span className="note-status" role="status">{status}</span>
          </div>
        </form>
      </div>
    </LearningPage>
  );
}
