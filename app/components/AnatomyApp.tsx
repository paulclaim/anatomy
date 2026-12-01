"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  BrainCircuit,
  ChevronDown,
  CircleHelp,
  Compass,
  FileText,
  Globe,
  Heart,
  LibraryBig,
  Microscope,
  NotebookPen,
  Play,
  Search,
  Share2,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import { OrganArt } from "./OrganArt";
import { OrganViewer } from "./OrganViewer";
import { NarrationControls } from "./NarrationControls";
import { GuidedLesson } from "./GuidedLesson";
import { LessonCatalog, LibraryPage, NotesPage, SystemsPage } from "./LearningPages";
import { getViewerCopy } from "../i18n/viewer";
import { getLearningCopy } from "../i18n/learning";
import { lessonNarration } from "../lib/learning";
import {
  getServerStudySearch, getStudySearch, loadLessonProgress, navigateStudy, readStudyLocation,
  saveLessonProgress, subscribeToStudyLocation, type LessonProgress, type LibraryFocus, type StudyLocation, type StudyPage,
} from "../lib/study-state";
import { describeOrgan, describeStructure } from "../lib/narration";
import { useNarrator } from "../lib/use-narrator";
import type { OrganId } from "../lib/anatomy-data";
import type { LocaleConfig } from "../i18n/config";
import { locales } from "../i18n/config";
import { buildOrgans, indexOrgans, type Organ } from "../i18n/merge";
import { format, type Dictionary, type UiDictionary } from "../i18n/types";

type Modal = "animation" | "system" | null;

const navigation = [
  ["explore", Compass], ["systems", BrainCircuit], ["lessons", BookOpen],
  ["library", LibraryBig], ["notes", NotebookPen],
] as const;

/**
 * Measurements like "250–350 g" begin with a digit, which Unicode treats as
 * neutral — inside an RTL paragraph the range gets visually reversed. Digits
 * are not "strong" characters, so `unicode-bidi: plaintext` cannot rescue it;
 * the run has to be isolated as LTR explicitly.
 */
function Measure({ children }: { children: string }) {
  return <bdi dir={/^[\d(]/.test(children.trim()) ? "ltr" : "auto"}>{children}</bdi>;
}

/**
 * Switches language by swapping the leading path segment, so the current
 * document is preserved rather than bouncing through the root redirect.
 *
 * The native <select> is stretched transparently over the whole pill rather
 * than sitting inline. A <label> only *focuses* a select when clicked — it does
 * not open it — so anything outside the select's own box (the globe, the
 * chevron, the padding) would otherwise be a dead zone. Overlaying it means a
 * click anywhere on the control opens the picker, while the visible row
 * underneath stays fully styleable.
 */
function LanguageSwitcher({ locale, t }: { locale: LocaleConfig; t: UiDictionary }) {
  return (
    <div className="language-switcher" title={t.language.label}>
      <Globe size={16} aria-hidden />
      <span className="language-current">{locale.nativeName}</span>
      <ChevronDown size={14} aria-hidden />
      <select
        aria-label={t.language.choose}
        value={locale.code}
        onChange={(event) => {
          const url = new URL(window.location.href);
          url.pathname = `/${event.target.value}`;
          window.location.assign(url);
        }}
      >
        {locales.map((entry) => (
          <option key={entry.code} value={entry.code} lang={entry.code}>
            {entry.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
}

export function AnatomyApp({ locale, dictionary }: { locale: LocaleConfig; dictionary: Dictionary }) {
  const t = dictionary.ui;
  const copy = useMemo(() => getLearningCopy(locale.code), [locale.code]);
  const organs = useMemo(() => buildOrgans(dictionary.organs), [dictionary.organs]);
  const organById = useMemo(() => indexOrgans(organs), [organs]);

  const search = useSyncExternalStore(subscribeToStudyLocation, getStudySearch, getServerStudySearch);
  const location = readStudyLocation(search);
  const { page, courseId, entryId, entryFocus, noteId, organId } = location;
  const [progressByOrgan, setProgressByOrgan] = useState<Partial<Record<OrganId, LessonProgress>>>({});
  const [autoRotate, setAutoRotate] = useState(true);
  const [compare, setCompare] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [query, setQuery] = useState("");
  const [mobileLibrary, setMobileLibrary] = useState(false);
  const [quizActive, setQuizActive] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const prefetched = useRef(new Set<OrganId>());
  const organ = organById[organId];
  const reference = organById[organId === "heart" ? "brain" : "heart"];
  const { player, state: speech } = useNarrator(locale.intl.replace("_", "-"));
  const courseOrgan = courseId ? organById[courseId] : null;
  const childrenMode = speech.childrenMode && Boolean(organ.childDescription);
  const organNarration = describeOrgan(organ, childrenMode);
  const courseProgress = courseId ? progressByOrgan[courseId] ?? loadLessonProgress(courseId) : null;
  const narration = courseOrgan && courseProgress
    ? lessonNarration(courseOrgan, organs, t, copy, locale.code, courseProgress) : organNarration;
  const filteredOrgans = useMemo(
    () =>
      organs.filter((item) =>
        `${item.name} ${item.system}`.toLocaleLowerCase(locale.code).includes(query.toLocaleLowerCase(locale.code)),
      ),
    [organs, query, locale.code],
  );

  useEffect(() => {
    if (!contentRef.current) return;
    gsap.fromTo(contentRef.current.querySelectorAll("[data-reveal]"),
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.48, stagger: 0.035, ease: "power2.out", overwrite: true },
    );
  }, [organId, page]);

  useEffect(() => {
    const resetAfterHistoryNavigation = () => {
      player.clear();
      setQuizActive(false);
      setCompare(false);
      setModal(null);
      setMobileLibrary(false);
    };
    window.addEventListener("popstate", resetAfterHistoryNavigation);
    return () => window.removeEventListener("popstate", resetAfterHistoryNavigation);
  }, [player]);

  const openPage = (next: StudyPage, changes: Partial<StudyLocation> = {}) => {
    player.prepare(organNarration);
    navigateStudy({ ...location, page: next, courseId: null, entryFocus: null, noteId: organId, ...changes });
    setQuizActive(false);
    setCompare(false);
    setModal(null);
    setMobileLibrary(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const openLesson = (id: OrganId) => {
    openPage("lessons", { courseId: id });
    player.autoRead(lessonNarration(organById[id], organs, t, copy, locale.code, progressByOrgan[id] ?? loadLessonProgress(id)));
  };

  const openLibrary = (id: OrganId, focus: LibraryFocus) => openPage("library", { entryId: id, entryFocus: focus });
  const openNote = (id: OrganId) => openPage("notes", { noteId: id });

  const selectOrgan = (id: OrganId) => {
    if (page !== "explore") openPage("explore", { organId: id });
    else navigateStudy({ ...location, organId: id });
    if (organById[id].illustrated) {
      ["organ", "microscopic", "compare", "location"].forEach((asset) => {
        const image = new Image();
        image.src = `/anatomy/${id}/${asset}.webp`;
      });
    }
    setMobileLibrary(false);
    setCompare(false);
    setQuizActive(false);
    setModal(null);
    player.autoRead(describeOrgan(organById[id], speech.childrenMode));
  };

  const changeExplanation = (enabled: boolean) => {
    player.setChildrenMode(enabled);
    const structure = organ.hotspots.find((hotspot) => speech.current?.id === `structure:${organ.id}:${hotspot.id}`);
    if (structure) player.autoRead(describeStructure(organ, structure, enabled));
    else if (!quizActive) player.autoRead(describeOrgan(organ, enabled));
  };

  // Warms the model in the HTTP cache while the pointer is still travelling,
  // so the switch usually renders without a visible loading pass.
  const prefetchOrgan = (id: OrganId) => {
    if (id === organId || prefetched.current.has(id)) return;
    prefetched.current.add(id);
    void fetch(organById[id].model, { priority: "low" } as RequestInit).catch(() => {});
  };

  return (
    <main className={`app-shell ${page === "explore" ? "" : "study-active"}`}>
      <header className="topbar">
        <button className="brand" type="button" onClick={() => selectOrgan("heart")} aria-label={t.brand.home}>
          <strong>Anatomy Atelier<sup>✦</sup></strong>
          <em>{t.brand.tagline}</em>
        </button>
        <nav className="main-nav" aria-label="Primary navigation">
          {navigation.map(([key, Icon]) => (
            <button key={key} type="button" className={page === key ? "active" : ""} aria-current={page === key ? "page" : undefined}
              onClick={() => openPage(key)}><Icon size={17} aria-hidden />{t.nav[key]}</button>
          ))}
        </nav>
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search.placeholder} />
        </label>
        <LanguageSwitcher locale={locale} t={t} />
        <button className="profile" aria-label={t.profile.open}><span>MA</span><ChevronDown size={15} /></button>
        <button className="mobile-library-trigger" onClick={() => { if (page !== "explore") openPage("explore"); setMobileLibrary(true); }} aria-label={t.library.open}><LibraryBig size={20} /></button>
      </header>

      {(page === "explore" || (page === "lessons" && courseOrgan)) && <NarrationControls
        player={player}
        state={speech}
        fallback={narration}
        t={t.narration}
        hasChildren={page === "explore" && Boolean(organ.childDescription)}
        showCurrentTitle={page === "lessons"}
        onModeChange={changeExplanation}
      />}

      {page === "systems" && <SystemsPage organs={organs} t={t} copy={copy} onExplore={selectOrgan} onLesson={openLesson} />}
      {page === "lessons" && (courseOrgan && courseProgress ? (
        <GuidedLesson key={courseOrgan.id} organ={courseOrgan} organs={organs} t={t} copy={copy} locale={locale.code}
          progress={courseProgress} onProgress={(progress) => {
            saveLessonProgress(courseOrgan.id, progress);
            setProgressByOrgan((previous) => ({ ...previous, [courseOrgan.id]: progress }));
          }}
          canRead={speech.supported === true} onAutoRead={player.autoRead} onRead={player.read}
          onBack={() => openPage("lessons")} onExplore={() => selectOrgan(courseOrgan.id)} />
      ) : <LessonCatalog organs={organs} copy={copy} onStart={openLesson} />)}
      {page === "library" && <LibraryPage organs={organs} t={t} copy={copy} locale={locale.code}
        selected={entryId} focus={entryFocus} onSelect={(id) => navigateStudy({ ...location, entryId: id, entryFocus: null })} onLesson={openLesson} onExplore={selectOrgan} onNote={openNote} />}
      <div hidden={page !== "notes"}><NotesPage organs={organs} t={t} copy={copy} selected={noteId} onSelect={(id) => navigateStudy({ ...location, noteId: id })} /></div>

      {page === "explore" && <>

      <div className="workspace">
        <aside className={`organ-library ${mobileLibrary ? "open" : ""}`}>
          <div className="panel-heading">
            <span>{t.library.title}</span>
            <button aria-label={t.library.close} className="mobile-close" onClick={() => setMobileLibrary(false)}><X size={17} /></button>
            <button aria-label={t.library.saved}><Bookmark size={17} /></button>
          </div>
          <div className="organ-list">
            {filteredOrgans.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`organ-item ${organId === item.id ? "active" : ""}`}
                onClick={() => selectOrgan(item.id)}
                onPointerEnter={() => prefetchOrgan(item.id)}
                onFocus={() => prefetchOrgan(item.id)}
                style={{ "--item-accent": item.accent } as React.CSSProperties}
              >
                <span className="organ-glyph">
                  <OrganArt organ={item} asset="thumb" alt="" size={47} />
                </span>
                <span><b>{item.name}</b><small>{item.system}</small></span>
                {organId === item.id && <Heart className="favorite" size={14} fill="currentColor" />}
              </button>
            ))}
          </div>
          <button className="view-all" onClick={() => setQuery("")}>{t.library.viewAll} <ArrowRight size={14} /></button>
          <blockquote>
            <Sparkles size={18} />
            <p>{t.library.quoteLine1}<br />{t.library.quoteLine2}</p>
            <em>{t.library.quoteSign}</em>
          </blockquote>
        </aside>

        <OrganViewer
          organ={organ}
          t={t}
          copy={getViewerCopy(locale.code)}
          openModelLabel={copy.openModel}
          autoRotate={autoRotate}
          onAutoRotate={setAutoRotate}
          compare={compare}
          onCompare={() => setCompare(!compare)}
          quizActive={quizActive}
          childrenMode={childrenMode}
          onStructureSelect={(hotspot) => player.autoRead(describeStructure(organ, hotspot, childrenMode))}
          onOrganClick={() => player.autoRead(organNarration)}
          onNarrate={player.autoRead}
          onRead={player.read}
          onQuizExit={() => { setQuizActive(false); player.prepare(organNarration); }}
        />

        <aside className="info-panel" ref={contentRef}>
          <div className="info-kicker" data-reveal><Heart size={13} fill="currentColor" /> {format(t.info.kicker, { organ: organ.name })}</div>
          <div className="info-title-row" data-reveal>
            <div><h1>{organ.name}</h1><em>{organ.poetic}</em></div>
            <span className="specimen-stamp">
              <OrganArt organ={organ} asset="organ" alt="" size={92} />
            </span>
          </div>
          <p className={`description ${childrenMode ? "children-description" : ""}`} data-reveal>{childrenMode ? organ.childDescription : organ.description}</p>
          <div className="rule" />
          <h2 data-reveal>{t.info.keyFacts}</h2>
          <dl className="key-facts">
            <div data-reveal><dt><span>◇</span> {t.info.size}</dt><dd><Measure>{organ.size}</Measure></dd></div>
            <div data-reveal><dt><span>♙</span> {t.info.weight}</dt><dd><Measure>{organ.weight}</Measure></dd></div>
            <div data-reveal><dt><span>⌁</span> {t.info.daily}</dt><dd><Measure>{organ.dailyFact}</Measure></dd></div>
            <div data-reveal><dt><span>⌖</span> {t.info.location}</dt><dd><Measure>{organ.location}</Measure></dd></div>
            <div data-reveal><dt><span>❋</span> {t.info.bloodSupply}</dt><dd><Measure>{organ.bloodSupply}</Measure></dd></div>
            <div data-reveal><dt><span>◈</span> {t.info.function}</dt><dd><Measure>{organ.function}</Measure></dd></div>
          </dl>
          <div className="medical-note" data-reveal><Stethoscope size={16} /><p><b>{t.info.medical}</b>{organ.medical}</p></div>
          <div className="fun-note" data-reveal><Sparkles size={15} /><p><b>{t.info.didYouKnow}</b>{organ.funFact}</p></div>
          <button className="lesson-button" data-reveal onClick={() => openLesson(organ.id)}>{t.info.viewLesson} <ArrowRight size={16} /></button>
          <div className="action-grid" data-reveal>
            <button onClick={() => setModal("animation")}><Play size={15} /> {t.info.animate}</button>
            <button onClick={() => { player.stop(); setQuizActive(true); setModal(null); }}><CircleHelp size={15} /> {t.info.quiz}</button>
            <button onClick={() => setCompare(!compare)} className={compare ? "active" : ""}><Share2 size={15} /> {t.info.compare}</button>
          </div>
        </aside>
      </div>

      {compare && (
        <section className="compare-strip" aria-label={t.compare.title}>
          <div className="compare-organ"><OrganArt organ={organ} asset="thumb" alt="" /><span>{t.compare.comparing}</span><strong>{organ.name}</strong><small>{organ.system}</small></div>
          <b>{t.compare.vs}</b>
          <div className="compare-organ"><OrganArt organ={reference} asset="thumb" alt="" /><span>{t.compare.reference}</span><strong>{reference.name}</strong><small>{reference.system}</small></div>
          <dl><div><dt>{t.compare.primaryRole}</dt><dd><Measure>{organ.function}</Measure></dd></div><div><dt>{t.compare.scale}</dt><dd><Measure>{organ.size}</Measure></dd></div></dl>
          <button onClick={() => setCompare(false)} aria-label={t.compare.close}><X size={16} /></button>
        </section>
      )}

      <section className="learning-cards" aria-label={format(t.cards.resources, { organ: organ.name })}>
        <article className="curiosity-card">
          <span>✿</span><p>{t.library.quoteLine1}<br />{t.library.quoteLine2}</p><em>{t.library.quoteSign}</em>
        </article>
        <article>
          <header><div><em>{t.cards.microscopic}</em><h3>{organ.tissue}</h3></div><Microscope size={17} /></header>
          <div className="microscope-visual organ-card-image"><OrganArt organ={organ} asset="microscopic" alt="" /></div>
          <button onClick={() => openLibrary(organ.id, "tissue")}>{t.cards.exploreTissue} <ArrowRight size={14} /></button>
        </article>
        <article>
          <header><div><em>{t.cards.compareOrgans}</em><h3>{organ.comparison}</h3></div><Share2 size={17} /></header>
          <div className="comparison-visual organ-card-image"><OrganArt organ={organ} asset="compare" alt="" /></div>
          <button onClick={() => setCompare(true)}>{t.cards.openComparison} <ArrowRight size={14} /></button>
        </article>
        <article>
          <header><div><em>{t.cards.functionAnimation}</em><h3>{organ.function}</h3></div><Play size={17} /></header>
          {/* The artwork itself is the control, so the play badge inside it is
              decorative rather than a nested button. */}
          <button
            type="button"
            className="function-visual organ-card-image"
            onClick={() => setModal("animation")}
            aria-label={format(t.cards.playAria, { organ: organ.name })}
          >
            <OrganArt organ={organ} asset="organ" alt="" />
            <i className="function-pulse" />
            <span className="play-badge"><Play size={18} fill="currentColor" /></span>
          </button>
          <button onClick={() => setModal("animation")}>{t.cards.playAnimation} <ArrowRight size={14} /></button>
        </article>
        <article>
          <header><div><em>{t.cards.clinicalNotes}</em><h3>{t.cards.commonConditions}</h3></div><FileText size={17} /></header>
          <ul>{organ.conditions.map((condition) => <li key={condition}>{condition}</li>)}</ul>
          <button onClick={() => openLibrary(organ.id, "conditions")}>{t.cards.seeAll} <ArrowRight size={14} /></button>
        </article>
        <article className="system-card">
          <header><div><em>{t.cards.whereItWorks}</em><h3>{organ.system}</h3></div><BrainCircuit size={17} /></header>
          <button
            type="button"
            className="system-visual organ-card-image"
            onClick={() => setModal("system")}
            aria-label={format(t.cards.systemAria, { organ: organ.name })}
          >
            <OrganArt organ={organ} asset="location" alt="" />
          </button>
          <button onClick={() => setModal("system")}>{t.cards.seeSystem} <ArrowRight size={14} /></button>
        </article>
      </section>

      {modal && <LearningModal type={modal} organ={organ} t={t} onClose={() => setModal(null)} />}
      {mobileLibrary && <button className="drawer-backdrop" aria-label={t.library.close} onClick={() => setMobileLibrary(false)} />}
      </>}
    </main>
  );
}

const MODAL_ICON: Record<Exclude<Modal, null>, string> = {
  animation: "▶",
  system: "⌖",
};

function LearningModal({
  type,
  organ,
  t,
  onClose,
}: {
  type: Exclude<Modal, null>;
  organ: Organ;
  t: UiDictionary;
  onClose: () => void;
}) {
  const vars = { organ: organ.name, location: organ.location };
  const title = format(type === "animation" ? t.modal.motionTitle : t.modal.bodyTitle, vars);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className={`learning-modal ${type === "system" ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label={t.modal.close}><X size={18} /></button>
        <span className="modal-icon">{MODAL_ICON[type]}</span>
        <em>{t.modal.guided}</em>
        <h2 id="modal-title">{title}</h2>
        {type === "system" ? (
          <>
            <p>{format(t.modal.systemIntro, vars)}</p>
            {/* Shown whole rather than cropped into the circular demo — the
                point of this view is the figure and its vessels. */}
            <figure className="modal-figure">
              <OrganArt organ={organ} asset="location" alt="" />
            </figure>
            <dl className="modal-facts">
              <div><dt>{t.modal.system}</dt><dd>{organ.system}</dd></div>
              <div><dt>{t.modal.primaryRole}</dt><dd><Measure>{organ.function}</Measure></dd></div>
              <div><dt>{t.modal.bloodSupply}</dt><dd><Measure>{organ.bloodSupply}</Measure></dd></div>
            </dl>
            <button className="lesson-button" onClick={onClose}>{t.modal.continueExploring} <ArrowRight size={16} /></button>
          </>
        ) : (
          <>
            <p>{t.modal.lessonBody}</p>
            <div className="modal-demo moving"><OrganArt organ={organ} asset="organ" alt="" /></div>
            <button className="lesson-button" onClick={onClose}>{t.modal.continueExploring} <ArrowRight size={16} /></button>
          </>
        )}
      </section>
    </div>
  );
}
