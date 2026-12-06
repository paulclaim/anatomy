"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bookmark,
  BrainCircuit,
  ChevronDown,
  CircleHelp,
  Compass,
  Droplet,
  Ear,
  Eye,
  FileText,
  Flame,
  Globe,
  Heart,
  HeartPulse,
  LibraryBig,
  Microscope,
  NotebookPen,
  Play,
  Search,
  Share2,
  Sparkles,
  Stethoscope,
  Thermometer,
  UserRound,
  Utensils,
  MapPin,
  X,
  Zap,
  ZoomIn,
} from "lucide-react";
import { BodyMap } from "./BodyMap";
import { ChildCareCard, ChildOrganHighlights } from "./ChildCareCards";
import { ElbowMotion, elbowStructureNarration } from "./ElbowMotion";
import { InteractiveLabsHub } from "./ExplorerPassport";
import { FunctionAnimation } from "./FunctionAnimation";
import { FavoritesContent, ProfileContent } from "./LearnerContent";
import { ModalDialog } from "./ModalDialog";
import { Measure, OrganComparison } from "./OrganComparison";
import { OrganArt } from "./OrganArt";
import { OrganViewer } from "./OrganViewer";
import { NarrationControls } from "./NarrationControls";
import { LessonReview } from "./LessonReview";
import { GuidedLesson, type OrganActivityLink } from "./GuidedLesson";
import { LessonCatalog, LibraryPage, NotesPage, SystemsPage } from "./LearningPages";
import { LungAtlas, lungStructureNarration } from "./LungAtlas";
import { EarExperiment } from "./EarExperiment";
import { HeartExperiment } from "./HeartExperiment";
import { PupilExperiment } from "./PupilExperiment";
import { SystemPathwayLesson } from "./SystemPathwayLesson";
import { bodyMapOrganNarration, bodyMapQuizNarration, getBodyMapCopy } from "../i18n/body-map";
import { getEarExperiment, earQuestionNarration } from "../i18n/ear-experiment";
import { getElbowCopy } from "../i18n/elbow-motion";
import { getHeartExperiment, heartQuestionNarration } from "../i18n/heart-experiment";
import { getLungAtlasCopy } from "../i18n/lung-atlas";
import {
  getPathway,
  isPathwayId,
  pathwayIds,
  pathwayQuizNarration,
  pathwayStopNarration,
  type PathwayId,
} from "../i18n/pathways";
import { getInteractionCopy } from "../i18n/interactions";
import { getIllustratedLabel, getViewerCopy } from "../i18n/viewer";
import { getLearningCopy } from "../i18n/learning";
import { getPupilExperiment, pupilQuestionNarration } from "../i18n/pupil-experiment";
import { lessonNarration } from "../lib/learning";
import type { LabId } from "../lib/explorer-badges";
import { lungAtlasDiagrams, type LungAtlasLayer } from "../lib/lung-atlas";
import { playHeartbeatPulse } from "../lib/sound-effects";
import {
  initialPathwayProgress, loadPathwayProgress, pathwayProgressKey, savePathwayProgress, type PathwayProgress,
} from "../lib/pathway-progress";
import { useBodyMapPractice } from "../lib/body-map-progress";
import { useReviewDay } from "../lib/structure-review";
import type { DailyReviewItem } from "../lib/practice-review";
import {
  getServerStudySearch, getStudySearch, lessonProgressKey, loadLessonProgress, navigateStudy, readStudyLocation, rememberLesson,
  saveLessonProgress, subscribeToStudyLocation, type ExperimentId, type LessonProgress, type LibraryFocus, type StudyLocation, type StudyPage,
} from "../lib/study-state";
import { describeOrgan, describeStructure, type Narration } from "../lib/narration";
import { useNarrator } from "../lib/use-narrator";
import { comparisonIllustrations, comparisonReference, type OrganId } from "../lib/anatomy-data";
import { prefersIllustratedView, type ViewMode } from "../lib/illustrated-view";
import { useLearner } from "../lib/learner";
import type { LocaleConfig } from "../i18n/config";
import { locales } from "../i18n/config";
import { buildOrgans, indexOrgans, type Organ } from "../i18n/merge";
import { format, type Dictionary, type UiDictionary } from "../i18n/types";

type Modal = "animation" | "system" | "compare" | "profile" | "favorites" | null;

const navigation = [
  ["explore", Compass], ["systems", BrainCircuit], ["lessons", BookOpen],
  ["library", LibraryBig], ["notes", NotebookPen],
] as const;

const pathwayIcons = {
  circulation: Heart,
  digestion: Utensils,
  senses: Eye,
  "kidney-filtration": Droplet,
  "blood-sugar": Activity,
  cooling: Thermometer,
  reflex: Zap,
  "fat-digestion": Flame,
  hearing: Ear,
} as const satisfies Record<PathwayId, typeof Heart>;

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
  const actions = getInteractionCopy(locale.code);
  const { learner, saveName, toggleFavorite } = useLearner();
  const organs = useMemo(() => buildOrgans(dictionary.organs), [dictionary.organs]);
  const organById = useMemo(() => indexOrgans(organs), [organs]);

  const search = useSyncExternalStore(subscribeToStudyLocation, getStudySearch, getServerStudySearch);
  const location = readStudyLocation(search);
  const { page, courseId, experiment, entryId, entryFocus, noteId, organId, reviewId, mapReviewId, pathwayReview, systemView, lungLayer } = location;
  const [mapOrgan, setMapOrgan] = useState<OrganId>("heart");
  const [progressByOrgan, setProgressByOrgan] = useState<Partial<Record<OrganId, LessonProgress>>>({});
  const [progressByPathway, setProgressByPathway] = useState<Partial<Record<PathwayId, PathwayProgress>>>({});
  const [, setBackupVersion] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [modal, setModal] = useState<Modal>(null);
  const [compareSelection, setCompareSelection] = useState<{ base: OrganId; target: OrganId } | null>(null);
  const [activityReturn, setActivityReturn] = useState<{ page: "explore" | "lessons" | "systems"; organId?: OrganId } | null>(null);
  const hydrated = useReviewDay() > 0;
  const mapPractice = useBodyMapPractice();
  const [query, setQuery] = useState("");
  const [mobileLibrary, setMobileLibrary] = useState(false);
  const [quizOpen, setQuizActive] = useState(false);
  const quizActive = quizOpen || reviewId !== null;
  const contentRef = useRef<HTMLDivElement>(null);
  const quizTrigger = useRef<HTMLButtonElement>(null);
  const prefetched = useRef(new Set<OrganId>());
  const organ = organById[organId];
  const reference = organById[comparisonReference[organId]];
  const hasComparisonIllustration = comparisonIllustrations[organId] === reference.id;
  const comparisonTitle = `${organ.name} ${t.compare.vs} ${reference.name}`;
  const modalReference = compareSelection?.base === organId && compareSelection.target !== organId
    ? organById[compareSelection.target] : reference;
  const hasModalComparisonIllustration = comparisonIllustrations[organId] === modalReference.id;
  const modalComparisonTitle = `${organ.name} ${t.compare.vs} ${modalReference.name}`;
  const favoriteOrgans = organs.filter(({ id }) => learner.favorites.includes(id));
  const { player, state: speech } = useNarrator(locale.intl.replace("_", "-"));
  const courseOrgan = courseId ? organById[courseId] : null;
  const pupilExperiment = getPupilExperiment(locale.code);
  const earExperiment = getEarExperiment(locale.code);
  const heartExperiment = getHeartExperiment(locale.code);
  const lungAtlasCopy = getLungAtlasCopy(locale.code);
  const activePathway = page === "systems" && isPathwayId(systemView) ? systemView : null;
  const elbowCopy = getElbowCopy(locale.code);
  const bodyMapCopy = getBodyMapCopy(locale.code);
  const childrenMode = speech.childrenMode && Boolean(organ.childDescription);
  const organNarration = describeOrgan(organ, childrenMode);
  const courseProgress = courseId ? progressByOrgan[courseId] ?? loadLessonProgress(courseId) : null;
  const getPathwayProgress = (id: PathwayId) => progressByPathway[id] ?? loadPathwayProgress(id);
  const activePathwayProgress = (activePathway ? getPathwayProgress(activePathway) : null) ?? initialPathwayProgress;
  let narration = organNarration;
  if (experiment === "pupil") narration = pupilQuestionNarration(pupilExperiment);
  else if (experiment === "hearing") narration = earQuestionNarration(earExperiment);
  else if (experiment === "heartbeat") narration = heartQuestionNarration(heartExperiment);
  else if (courseOrgan && courseProgress) narration = lessonNarration(courseOrgan, organs, t, copy, locale.code, courseProgress);
  else if (activePathway) narration = pathwayReview ? pathwayQuizNarration(activePathway, locale.code)
    : pathwayStopNarration(activePathway, locale.code, activePathwayProgress.step);
  else if (page === "systems" && lungLayer) narration = lungStructureNarration(locale.code, lungAtlasDiagrams[lungLayer].markers[0].id);
  else if (page === "systems" && systemView === "elbow-motion") narration = elbowStructureNarration(locale.code, "biceps");
  else if (page === "systems" && systemView === "map") narration = mapReviewId
    ? bodyMapQuizNarration(organById[mapReviewId], locale.code)
    : bodyMapOrganNarration(organById[mapOrgan], locale.code, speech.childrenMode);
  else if (page === "library") {
    const entryOrgan = organById[entryId];
    narration = describeOrgan(entryOrgan, speech.childrenMode && Boolean(entryOrgan.childDescription));
  }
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
      setModal(null);
      setMobileLibrary(false);
      setActivityReturn(null);
    };
    window.addEventListener("popstate", resetAfterHistoryNavigation);
    return () => window.removeEventListener("popstate", resetAfterHistoryNavigation);
  }, [player]);

  useEffect(() => {
    if (courseId) rememberLesson(courseId);
  }, [courseId]);

  const openPage = (next: StudyPage, changes: Partial<StudyLocation> = {}, preserveReturn = false) => {
    player.prepare(organNarration);
    navigateStudy({ ...location, page: next, courseId: null, experiment: null, reviewId: null,
      mapReviewId: null, pathwayReview: false, systemView: null, lungLayer: null, entryFocus: null, noteId: organId, ...changes });
    if (!preserveReturn) setActivityReturn(null);
    setQuizActive(false);
    setModal(null);
    setMobileLibrary(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const openLesson = (id: OrganId) => {
    openPage("lessons", { courseId: id });
    player.autoRead(lessonNarration(organById[id], organs, t, copy, locale.code, progressByOrgan[id] ?? loadLessonProgress(id)));
  };

  const openOrganExperiment = (
    targetOrgan: OrganId,
    targetExperiment: ExperimentId,
    narrationItem: Narration,
    fromPage: "explore" | "lessons" | "systems" = "lessons",
    preserveOrganReturn = true,
  ) => {
    openPage("lessons", { courseId: targetOrgan, experiment: targetExperiment });
    setActivityReturn(preserveOrganReturn ? { page: fromPage, organId: targetOrgan } : { page: fromPage });
    player.autoRead(narrationItem);
  };

  const openPupilExperiment = (fromPage: "explore" | "lessons" | "systems" = "lessons", preserveOrganReturn = true) => {
    openOrganExperiment("eyeball", "pupil", pupilQuestionNarration(pupilExperiment), fromPage, preserveOrganReturn);
  };

  const openEarExperiment = (fromPage: "explore" | "lessons" | "systems" = "lessons", preserveOrganReturn = true) => {
    openOrganExperiment("ear", "hearing", earQuestionNarration(earExperiment), fromPage, preserveOrganReturn);
  };

  const openHeartExperiment = (fromPage: "explore" | "lessons" | "systems" = "lessons", preserveOrganReturn = true) => {
    openOrganExperiment("heart", "heartbeat", heartQuestionNarration(heartExperiment), fromPage, preserveOrganReturn);
  };

  const openPathway = (id: PathwayId) => {
    openPage("systems", { systemView: id });
    player.autoRead(pathwayStopNarration(id, locale.code, getPathwayProgress(id)?.step ?? initialPathwayProgress.step));
  };

  const openLungLayer = (level: LungAtlasLayer, preserveReturn = false) => {
    openPage("systems", { systemView: "lung-atlas", lungLayer: level }, preserveReturn);
  };

  const openLab = (labId: LabId, fromPage: "lessons" | "systems") => {
    switch (labId) {
      case "heartbeat":
        openHeartExperiment(fromPage, false);
        break;
      case "pupil":
        openPupilExperiment(fromPage, false);
        break;
      case "hearing":
        openEarExperiment(fromPage, false);
        break;
      case "elbow":
        openPage("systems", { systemView: "elbow-motion" });
        setActivityReturn({ page: fromPage });
        break;
      case "lung-atlas":
        openLungLayer("lungs");
        setActivityReturn({ page: fromPage });
        break;
    }
  };

  const returnToLungOnMap = () => {
    setMapOrgan("lungs");
    openPage("systems", { systemView: "map" });
  };

  const getOrganActivity = (targetOrganId: OrganId, fromPage: "explore" | "lessons"): OrganActivityLink | undefined => {
    if (targetOrganId === "heart") {
      return {
        label: heartExperiment.title,
        lang: heartExperiment.lang,
        icon: <HeartPulse size={16} aria-hidden />,
        onOpen: () => openHeartExperiment(fromPage),
      };
    }
    if (targetOrganId === "eyeball") {
      return {
        label: pupilExperiment.title,
        lang: pupilExperiment.lang,
        icon: <Eye size={16} aria-hidden />,
        onOpen: () => openPupilExperiment(fromPage),
      };
    }
    if (targetOrganId === "ear") {
      return {
        label: earExperiment.title,
        lang: earExperiment.lang,
        icon: <Ear size={16} aria-hidden />,
        onOpen: () => openEarExperiment(fromPage),
      };
    }
    if (targetOrganId === "lungs") {
      return {
        label: lungAtlasCopy.title,
        lang: lungAtlasCopy.lang,
        icon: <ZoomIn size={16} aria-hidden />,
        onOpen: () => {
          openLungLayer("lungs");
          setActivityReturn({ page: fromPage, organId: "lungs" });
        },
      };
    }
    if (targetOrganId === "skeleton" || targetOrganId === "muscles") {
      return {
        label: elbowCopy.title,
        lang: elbowCopy.lang,
        icon: <Activity size={16} aria-hidden />,
        onOpen: () => {
          openPage("systems", { systemView: "elbow-motion" });
          setActivityReturn({ page: fromPage, organId: targetOrganId });
        },
      };
    }
    return undefined;
  };

  const activityBackLabel = activityReturn?.page === "explore"
    ? t.nav.explore
    : activityReturn?.page === "lessons"
      ? (activityReturn.organId ? undefined : t.nav.lessons)
      : activityReturn?.page === "systems"
        ? t.nav.systems
        : undefined;

  const returnFromActivity = (fallback: () => void) => {
    const origin = activityReturn;
    setActivityReturn(null);
    if (origin?.page === "explore" && origin.organId) openPage("explore", { organId: origin.organId });
    else if (origin?.page === "lessons") {
      if (origin.organId) openLesson(origin.organId);
      else openPage("lessons");
    } else if (origin?.page === "systems") openPage("systems");
    else fallback();
  };

  const catalogProgress = hydrated
    ? Object.fromEntries(organs.map(({ id }) => [id, progressByOrgan[id] ?? loadLessonProgress(id)])) as Partial<Record<OrganId, LessonProgress>>
    : {};
  const catalogPathwayProgress = hydrated
    ? Object.fromEntries(pathwayIds.map((id) => [id, progressByPathway[id] ?? loadPathwayProgress(id)])) as Partial<Record<PathwayId, PathwayProgress | null>>
    : {};
  const exploreActivity = getOrganActivity(organ.id, "explore");
  const courseActivity = courseOrgan ? getOrganActivity(courseOrgan.id, "lessons") : undefined;
  const completedOrgans = hydrated
    ? organs.filter(({ id }) => (catalogProgress[id]?.question ?? 0) >= 2).map(({ id }) => id)
    : [];
  const completedLessonsCount = completedOrgans.length;
  const completedPathwaysCount = hydrated
    ? pathwayIds.filter((id) => getPathwayProgress(id)?.completed).length : 0;
  const mapScoreText = mapPractice.result
    ? `${mapPractice.result.quiz.questions.length - mapPractice.result.quiz.missed.length} / ${mapPractice.result.quiz.questions.length}`
    : "—";

  const openReview = (item: DailyReviewItem) => {
    if (item.kind === "structure") openPage("explore", { organId: item.organId, reviewId: item.structureId });
    else if (item.kind === "map") openPage("systems", { systemView: "map", mapReviewId: item.id });
    else {
      openPage("systems", { systemView: item.id, pathwayReview: true });
      player.autoRead(pathwayQuizNarration(item.id, locale.code));
    }
  };

  const openLibrary = (id: OrganId, focus: LibraryFocus) => openPage("library", { entryId: id, entryFocus: focus });
  const openNote = (id: OrganId) => openPage("notes", { noteId: id });

  const refreshBackupProgress = (changed: readonly string[]) => {
    if (!changed.length) return;
    const lessons = organs.filter(({ id }) => changed.includes(lessonProgressKey(id)));
    const pathways = pathwayIds.filter((id) => changed.includes(pathwayProgressKey(id)));
    if (lessons.length) setProgressByOrgan((current) => {
      const next = { ...current };
      for (const { id } of lessons) delete next[id];
      return next;
    });
    if (pathways.length) setProgressByPathway((current) => {
      const next = { ...current };
      for (const id of pathways) delete next[id];
      return next;
    });
    setBackupVersion((value) => value + 1);
  };

  const selectOrgan = (id: OrganId) => {
    if (page !== "explore") openPage("explore", { organId: id });
    else navigateStudy({ ...location, organId: id, reviewId: null });
    if (organById[id].illustrated) {
      ["organ", "microscopic", "location"].forEach((asset) => {
        const image = new Image();
        image.src = `/anatomy/${id}/${asset}.webp`;
      });
    }
    setMobileLibrary(false);
    setQuizActive(false);
    setModal(null);
    player.autoRead(describeOrgan(organById[id], speech.childrenMode));
  };

  const openModel = (id: OrganId) => {
    selectOrgan(id);
    setViewMode("model");
  };

  const changeExplanation = (enabled: boolean) => {
    player.setChildrenMode(enabled);
    if (page === "explore") {
      const structure = organ.hotspots.find((hotspot) => speech.current?.id === `structure:${organ.id}:${hotspot.id}`);
      if (structure) player.autoRead(describeStructure(organ, structure, enabled));
      else if (!quizActive) player.autoRead(describeOrgan(organ, enabled));
    } else if (page === "systems" && systemView === "map") {
      const mapSelected = organById[mapOrgan];
      player.autoRead(bodyMapOrganNarration(mapSelected, locale.code, enabled && Boolean(mapSelected.childDescription)));
    } else if (page === "library") {
      const entryOrgan = organById[entryId];
      player.autoRead(describeOrgan(entryOrgan, enabled && Boolean(entryOrgan.childDescription)));
    }
  };

  // Warms the model in the HTTP cache while the pointer is still travelling,
  // so the switch usually renders without a visible loading pass.
  const prefetchOrgan = (id: OrganId) => {
    if (id === organId || prefetched.current.has(id) || viewMode === "illustration" || prefersIllustratedView()) return;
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
        <button className="profile" type="button" aria-label={t.profile.open} aria-haspopup="dialog"
          onClick={() => setModal("profile")}>
          <span aria-hidden>{learner.name ? Array.from(learner.name).slice(0, 2).join("") : <UserRound size={17} />}</span>
        </button>
        <button className="mobile-library-trigger" onClick={() => { if (page !== "explore") openPage("explore"); setMobileLibrary(true); }} aria-label={t.library.open}><LibraryBig size={20} /></button>
      </header>

      {page !== "notes" && <NarrationControls
        player={player}
        state={speech}
        fallback={narration}
        t={t.narration}
        hasChildren={
          page === "explore" ? Boolean(organ.childDescription)
            : page === "library" ? Boolean(organById[entryId].childDescription)
              : page === "systems" && !activePathway && !lungLayer && systemView !== "elbow-motion"
                ? Boolean(organById[mapOrgan].childDescription)
                : false
        }
        showCurrentTitle={
          (page === "lessons" && Boolean(courseOrgan))
          || Boolean(activePathway)
          || Boolean(lungLayer)
          || systemView === "elbow-motion"
          || systemView === "map"
          || page === "library"
        }
        onModeChange={changeExplanation}
      />}

      {page === "systems" && (activePathway ? (
        <SystemPathwayLesson
          key={`${activePathway}:${pathwayReview}`}
          pathwayId={activePathway}
          locale={locale.code}
          t={t}
          copy={copy}
          organs={organById}
          progress={activePathwayProgress}
          reviewing={pathwayReview}
          canRead={speech.supported === true}
          onProgress={(progress) => {
            const saved = savePathwayProgress(activePathway, progress);
            setProgressByPathway((previous) => ({ ...previous, [activePathway]: saved }));
          }}
          onPrepare={player.prepare}
          onAutoRead={player.autoRead}
          onRead={player.read}
          onBack={() => openPage(pathwayReview ? "lessons" : "systems")}
          onExplore={openModel}
          onLesson={openLesson}
          onHeartDiagram={() => { selectOrgan("heart"); setViewMode("illustration"); }}
        />
      ) : lungLayer ? (
        <LungAtlas key={lungLayer} layer={lungLayer} locale={locale.code} backLabel={activityBackLabel}
          canRead={speech.supported === true} childrenMode={speech.childrenMode}
          onAutoRead={player.autoRead} onRead={player.read}
          onLayer={(level) => openLungLayer(level, true)} onBack={() => returnFromActivity(returnToLungOnMap)} />
      ) : systemView === "elbow-motion" ? (
        <ElbowMotion locale={locale.code} backLabel={activityBackLabel ?? t.nav.systems}
          canRead={speech.supported === true} childrenMode={speech.childrenMode}
          onAutoRead={player.autoRead} onRead={player.read}
          onBack={() => returnFromActivity(() => openPage("systems"))} />
      ) : systemView === "map" ? (
        <BodyMap key={mapReviewId ?? "map"} organs={organById} locale={locale.code} t={t} copy={copy} selected={mapOrgan}
          reviewId={mapReviewId} canRead={speech.supported === true} childrenMode={speech.childrenMode}
          onAutoRead={player.autoRead} onRead={player.read}
          onSelect={setMapOrgan} onBack={() => openPage(mapReviewId ? "lessons" : "systems")}
          onExplore={openModel} onLesson={openLesson} onOpenLungAtlas={() => openLungLayer("lungs")} />
      ) : (
        <SystemsPage organs={organs} t={t} copy={copy} childrenMode={speech.childrenMode} onExplore={openModel} onLesson={openLesson}>
          <InteractiveLabsHub
            locale={locale.code}
            completedOrgans={completedOrgans}
            canRead={speech.supported === true}
            onRead={player.read}
            onOpenLab={(labId) => openLab(labId, "systems")}
            onOpenOrganLesson={openLesson}
            organs={organs}
          />
          <section className="system-pathways" aria-labelledby="system-pathways-title">
            <h2 id="system-pathways-title">{copy.pathwaysTitle}</h2>
            <div className="system-feature-links">
              {pathwayIds.map((id) => {
                const Icon = pathwayIcons[id];
                const pathway = getPathway(id, locale.code);
                const progress = getPathwayProgress(id);
                return (
                  <button key={id} type="button" onClick={() => openPathway(id)}>
                    <Icon size={22} aria-hidden />
                    <span className="system-feature-copy">
                      <strong lang={pathway.contentLang}>{pathway.title}</strong>
                      <small lang={pathway.contentLang}>{pathway.intro}</small>
                      {progress && <small className="system-feature-status">{progress.completed ? copy.pathwayCompleted : copy.resumePathway}</small>}
                    </span>
                    <ArrowRight className="study-arrow" size={17} aria-hidden />
                  </button>
                );
              })}
            </div>
          </section>
          <div className="system-feature-links">
            <button type="button" onClick={() => openPage("systems", { systemView: "map" })}>
              <MapPin size={22} aria-hidden /><strong>{bodyMapCopy.title}</strong>
              <ArrowRight className="study-arrow" size={17} aria-hidden />
            </button>
            <button type="button" onClick={() => openPage("systems", { systemView: "elbow-motion" })} lang={elbowCopy.lang}>
              <Activity size={22} aria-hidden />
              <span className="system-feature-copy"><strong>{elbowCopy.title}</strong><small>{elbowCopy.system}</small></span>
              <ArrowRight className="study-arrow" size={17} aria-hidden />
            </button>
          </div>
        </SystemsPage>
      ))}
      {page === "lessons" && (experiment === "pupil" ? (
        <PupilExperiment copy={pupilExperiment} backLabel={activityBackLabel}
          onBack={() => returnFromActivity(() => openLesson("eyeball"))}
          onPrepare={player.prepare} onAutoRead={player.autoRead} />
      ) : experiment === "hearing" ? (
        <EarExperiment copy={earExperiment} backLabel={activityBackLabel}
          onBack={() => returnFromActivity(() => openLesson("ear"))}
          onPrepare={player.prepare} onAutoRead={player.autoRead} />
      ) : experiment === "heartbeat" ? (
        <HeartExperiment copy={heartExperiment} backLabel={activityBackLabel}
          onBack={() => returnFromActivity(() => openLesson("heart"))}
          onPrepare={player.prepare} onAutoRead={player.autoRead} onPulseSound={playHeartbeatPulse} />
      ) : courseOrgan && courseProgress ? (
        <GuidedLesson key={courseOrgan.id} organ={courseOrgan} organs={organs} t={t} copy={copy} locale={locale.code}
          progress={courseProgress} onProgress={(progress) => {
            saveLessonProgress(courseOrgan.id, progress);
            setProgressByOrgan((previous) => ({ ...previous, [courseOrgan.id]: progress }));
          }}
          canRead={speech.supported === true} onAutoRead={player.autoRead} onRead={player.read}
          onBack={() => openPage("lessons")} onExplore={() => openModel(courseOrgan.id)}
          activity={courseActivity} />
      ) : <LessonCatalog organs={organs} t={t} copy={copy} progressByOrgan={catalogProgress} onStart={openLesson}>
        <InteractiveLabsHub
          locale={locale.code}
          completedOrgans={completedOrgans}
          canRead={speech.supported === true}
          onRead={player.read}
          onOpenLab={(labId) => openLab(labId, "lessons")}
          onOpenOrganLesson={openLesson}
          organs={organs}
        />
        <LessonReview organs={organs} locale={locale.code} openModelLabel={copy.openModel} viewLessonLabel={t.info.viewLesson}
          onStart={openLesson} onReview={openReview} onExplore={openModel}
          onExploreMap={(id) => { setMapOrgan(id); openPage("systems", { systemView: "map" }); }}
          onOpenPathway={openPathway} />
      </LessonCatalog>)}
      {page === "library" && <LibraryPage organs={organs} t={t} copy={copy} locale={locale.code}
        selected={entryId} focus={entryFocus} childrenMode={speech.childrenMode}
        canRead={speech.supported === true} onRead={player.read}
        onSelect={(id) => navigateStudy({ ...location, entryId: id, entryFocus: null })} onLesson={openLesson} onExplore={openModel} onNote={openNote} />}
      <div hidden={page !== "notes"}><NotesPage organs={organs} t={t} copy={copy} selected={noteId} onSelect={(id) => navigateStudy({ ...location, noteId: id })} /></div>

      {page === "explore" && <>

      <div className="workspace">
        <aside className={`organ-library ${mobileLibrary ? "open" : ""}`}>
          <div className="panel-heading">
            <span>{t.library.title}</span>
            <button aria-label={t.library.close} className="mobile-close" onClick={() => setMobileLibrary(false)}><X size={17} /></button>
            <button type="button" aria-label={t.library.saved} aria-haspopup="dialog" onClick={() => setModal("favorites")}>
              <Bookmark size={17} aria-hidden />
            </button>
          </div>
          <div className="organ-list">
            {filteredOrgans.map((item) => {
              const saved = learner.favorites.includes(item.id);
              return (
                <div className={`organ-list-row${organId === item.id ? " active" : ""}`} key={item.id}
                  style={{ "--item-accent": item.accent } as React.CSSProperties}>
                  <button
                    type="button"
                    className="organ-item"
                    aria-pressed={organId === item.id}
                    onClick={() => selectOrgan(item.id)}
                    onPointerEnter={(event) => { if (event.pointerType === "mouse") prefetchOrgan(item.id); }}
                    onFocus={() => prefetchOrgan(item.id)}
                  >
                    <span className="organ-glyph"><OrganArt organ={item} asset="thumb" alt="" size={47} /></span>
                    <span><b>{item.name}</b><small>{item.system}</small></span>
                  </button>
                  <button type="button" className="favorite-control"
                    aria-label={format(saved ? actions.removeFavorite : actions.addFavorite, { organ: item.name })}
                    aria-pressed={saved} onClick={() => toggleFavorite(item.id)}>
                    <Bookmark size={17} fill={saved ? "currentColor" : "none"} aria-hidden />
                  </button>
                </div>
              );
            })}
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
          illustratedLabel={getIllustratedLabel(locale.code)}
          mode={viewMode}
          onModeChange={setViewMode}
          autoRotate={autoRotate}
          onAutoRotate={setAutoRotate}
          compare={modal === "compare"}
          onCompare={() => setModal("compare")}
          keyboardHint={actions.keyboardHint}
          quizActive={quizActive}
          reviewId={reviewId}
          childrenMode={childrenMode}
          onStructureSelect={(hotspot) => player.autoRead(describeStructure(organ, hotspot, childrenMode))}
          onOrganClick={() => player.autoRead(organNarration)}
          onNarrate={player.autoRead}
          onRead={player.read}
          onQuizExit={() => {
            if (reviewId) {
              openPage("lessons");
              return;
            }
            setQuizActive(false);
            player.prepare(organNarration);
            window.requestAnimationFrame(() => quizTrigger.current?.focus());
          }}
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
          {childrenMode ? (
            <ChildOrganHighlights
              organId={organ.id}
              organName={organ.name}
              locale={locale.code}
              canRead={speech.supported === true}
              onRead={player.read}
            />
          ) : (
            <div className="medical-note" data-reveal><Stethoscope size={16} /><p><b>{t.info.medical}</b>{organ.medical}</p></div>
          )}
          <div className="fun-note" data-reveal><Sparkles size={15} /><p><b>{t.info.didYouKnow}</b>{organ.funFact}</p></div>
          <button className="lesson-button" data-reveal onClick={() => openLesson(organ.id)}>{t.info.viewLesson} <ArrowRight size={16} /></button>
          {exploreActivity && (
            <button type="button" className="activity-button" data-reveal lang={exploreActivity.lang} onClick={exploreActivity.onOpen}>
              <span>{exploreActivity.icon}{exploreActivity.label}</span>
              <ArrowRight size={15} aria-hidden />
            </button>
          )}
          <div className="action-grid" data-reveal>
            <button onClick={() => setModal("animation")}><Play size={15} /> {t.info.animate}</button>
            <button ref={quizTrigger} onClick={() => { player.stop(); setQuizActive(true); setModal(null); }}><CircleHelp size={15} /> {t.info.quiz}</button>
            <button aria-haspopup="dialog" onClick={() => setModal("compare")}><Share2 size={15} /> {t.info.compare}</button>
          </div>
        </aside>
      </div>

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
          <header><div><em>{t.cards.compareOrgans}</em><h3>{comparisonTitle}</h3></div><Share2 size={17} /></header>
          <div className="comparison-visual organ-card-image">
            {hasComparisonIllustration ? (
              <OrganArt organ={organ} asset="compare" alt="" />
            ) : (
              <>
                <OrganArt organ={organ} asset="thumb" alt="" />
                <OrganArt organ={reference} asset="thumb" alt="" />
              </>
            )}
          </div>
          <button aria-haspopup="dialog" onClick={() => setModal("compare")}>{t.cards.openComparison} <ArrowRight size={14} /></button>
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
            <span className="play-badge"><Play size={18} fill="currentColor" /></span>
          </button>
          <button onClick={() => setModal("animation")}>{t.cards.playAnimation} <ArrowRight size={14} /></button>
        </article>
        {childrenMode ? (
          <ChildCareCard
            organId={organ.id}
            organName={organ.name}
            locale={locale.code}
            canRead={speech.supported === true}
            onRead={player.read}
          />
        ) : (
          <article>
            <header><div><em>{t.cards.clinicalNotes}</em><h3>{t.cards.commonConditions}</h3></div><FileText size={17} /></header>
            <ul>{organ.conditions.map((condition) => <li key={condition}>{condition}</li>)}</ul>
            <button onClick={() => openLibrary(organ.id, "conditions")}>{t.cards.seeAll} <ArrowRight size={14} /></button>
          </article>
        )}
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

      {mobileLibrary && <button className="drawer-backdrop" aria-label={t.library.close} onClick={() => setMobileLibrary(false)} />}
      </>}
      {modal === "animation" && <ModalDialog title={format(t.modal.motionTitle, { organ: organ.name })}
        closeLabel={t.modal.close} className="wide" onClose={() => { player.prepare(organNarration); setModal(null); }}>
        <FunctionAnimation
          organ={organ}
          locale={locale.code}
          copy={actions}
          t={t}
          canRead={speech.supported === true}
          childrenMode={childrenMode}
          onAutoRead={player.autoRead}
          onRead={player.read}
        />
      </ModalDialog>}
      {modal === "system" && <ModalDialog title={format(t.modal.bodyTitle, { organ: organ.name })}
        closeLabel={t.modal.close} className="wide" onClose={() => setModal(null)}>
        <SystemContent organ={organ} t={t} onClose={() => setModal(null)} />
      </ModalDialog>}
      {modal === "compare" && <ModalDialog title={modalComparisonTitle} closeLabel={t.compare.close}
        className="wide" onClose={() => { setModal(null); setCompareSelection(null); }}>
        {hasModalComparisonIllustration && (
          <figure className="modal-figure comparison-illustration">
            <OrganArt organ={organ} asset="compare" alt={modalComparisonTitle} size={720} />
          </figure>
        )}
        <OrganComparison organ={organ} reference={modalReference} options={organs}
          onSelectReference={(target) => setCompareSelection({ base: organId, target })} t={t} />
      </ModalDialog>}
      {modal === "profile" && <ModalDialog title={actions.profile} closeLabel={t.modal.close} className="wide" onClose={() => setModal(null)}>
        <ProfileContent copy={actions} locale={locale.code} name={learner.name}
          completed={completedLessonsCount} total={organs.length}
          pathwaysLabel={copy.pathwaysTitle} pathwaysCompleted={completedPathwaysCount} pathwaysTotal={pathwayIds.length}
          mapLabel={bodyMapCopy.title} mapScore={mapScoreText}
          favorites={favoriteOrgans.length} favoritesLabel={t.library.saved}
          storageError={copy.storageError}
          organs={organs}
          progressByOrgan={catalogProgress}
          progressByPathway={catalogPathwayProgress}
          onOpenOrgan={selectOrgan}
          onSave={(name) => {
            const saved = saveName(name);
            if (saved) setModal(null);
            return saved;
          }} onFavorites={() => setModal("favorites")} onRestore={refreshBackupProgress} />
      </ModalDialog>}
      {modal === "favorites" && <ModalDialog title={t.library.saved} closeLabel={t.modal.close} onClose={() => setModal(null)}>
        <FavoritesContent organs={favoriteOrgans} copy={actions} onExplore={openModel} onRemove={toggleFavorite} />
      </ModalDialog>}
    </main>
  );
}

function SystemContent({ organ, t, onClose }: { organ: Organ; t: UiDictionary; onClose: () => void }) {
  return (
    <>
      <p>{format(t.modal.systemIntro, { organ: organ.name, location: organ.location })}</p>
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
  );
}
