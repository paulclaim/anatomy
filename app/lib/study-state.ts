import { organIds, structureById, type OrganId } from "./anatomy-data";
import { isPathwayId, pathwayIds } from "../i18n/pathways";
import { lungAtlasLayers } from "./lung-atlas";

const pages = ["explore", "systems", "lessons", "library", "notes"] as const;
export type StudyPage = typeof pages[number];
export type LibraryFocus = "tissue" | "conditions" | null;

function isOrganId(value: unknown): value is OrganId {
  return organIds.some((id) => id === value);
}

const systemViews = [...pathwayIds, "map", "lung-atlas", "elbow-motion"] as const;
export type SystemView = (typeof systemViews)[number];

const organExperiments: Partial<Record<OrganId, "pupil" | "hearing" | "heartbeat">> = {
  eyeball: "pupil",
  ear: "hearing",
  heart: "heartbeat",
};
export type ExperimentId = NonNullable<(typeof organExperiments)[OrganId]>;

function resolveExperiment(page: StudyPage, courseId: OrganId | null, experiment: unknown): ExperimentId | null {
  if (page !== "lessons" || !courseId) return null;
  const expected = organExperiments[courseId];
  return expected && experiment === expected ? expected : null;
}

export function readStudyLocation(search: string) {
  const params = new URLSearchParams(search);
  const page = pages.find((item) => item === params.get("view")) ?? "explore";
  const getOrgan = (key: string) => {
    const value = params.get(key);
    return isOrganId(value) ? value : null;
  };
  const organId = getOrgan("organ") ?? "heart";
  const focus = params.get("focus");
  const review = params.get("review");
  const system = params.get("system");
  const systemView = page === "systems" ? (systemViews.find((item) => item === system) ?? null) : null;
  const layer = params.get("layer");
  const courseId = page === "lessons" ? getOrgan("lesson") : null;
  const experiment = resolveExperiment(page, courseId, params.get("experiment"));
  return {
    page,
    organId,
    reviewId: page === "explore" && structureById[organId].hotspots.some(({ id }) => id === review) ? review : null,
    mapReviewId: systemView === "map" && isOrganId(review) ? review : null,
    pathwayReview: isPathwayId(systemView) && review === "order",
    systemView,
    lungLayer: systemView === "lung-atlas" ? (lungAtlasLayers.find((item) => item === layer) ?? "lungs") : null,
    courseId,
    experiment,
    entryId: getOrgan("entry") ?? "heart",
    entryFocus: (page === "library" && (focus === "tissue" || focus === "conditions") ? focus : null) as LibraryFocus,
    noteId: getOrgan("note") ?? organId,
  };
}

export type StudyLocation = ReturnType<typeof readStudyLocation>;

const locationEvent = "anatomy-location-changed";
export const getStudySearch = () => window.location.search;
export const getServerStudySearch = () => "";

export function subscribeToStudyLocation(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener(locationEvent, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(locationEvent, notify);
  };
}

export function navigateStudy(location: StudyLocation) {
  const url = new URL(window.location.href);
  let review = location.page === "explore" ? location.reviewId : null;
  if (location.page === "systems") {
    if (location.systemView === "map") review = location.mapReviewId;
    else if (location.pathwayReview && isPathwayId(location.systemView)) review = "order";
  }
  const values = {
    view: location.page === "explore" ? null : location.page,
    organ: location.organId === "heart" ? null : location.organId,
    lesson: location.courseId,
    experiment: resolveExperiment(location.page, location.courseId, location.experiment),
    system: location.page === "systems" ? location.systemView : null,
    layer: location.page === "systems" && location.systemView === "lung-atlas" ? location.lungLayer : null,
    review,
    entry: location.entryId === "heart" ? null : location.entryId,
    focus: location.entryFocus,
    note: location.page === "notes" && location.noteId !== location.organId ? location.noteId : null,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href !== window.location.href) {
    window.history.pushState(null, "", url);
    window.dispatchEvent(new Event(locationEvent));
  }
}

export type LessonProgress = {
  step: number;
  question: number;
  picked: OrganId | null;
  score: number;
};

export const initialLessonProgress: LessonProgress = { step: 0, question: 0, picked: null, score: 0 };
export const lessonProgressKey = (id: OrganId) => `anatomy-lesson-v1:${id}`;
export const recentLessonKey = "anatomy-recent-lesson-v1";

export function loadRecentLesson(): OrganId | null {
  try {
    const id = localStorage.getItem(recentLessonKey);
    return isOrganId(id) ? id : null;
  } catch {
    return null;
  }
}

export function rememberLesson(id: OrganId) {
  try { localStorage.setItem(recentLessonKey, id); }
  catch { /* Resuming remains available for lessons with saved progress. */ }
}


export function parseLessonProgress(raw: string | null): LessonProgress {
  try {
    const value = JSON.parse(raw ?? "null");
    if (value && [0, 1, 2, 3].includes(value.step)
      && [0, 1, 2].includes(value.question) && [0, 1, 2].includes(value.score)
      && (value.picked === null || isOrganId(value.picked))
      && (value.step === 3 || (value.question === 0 && value.picked === null && value.score === 0))
      && (value.question !== 2 || value.picked === null)
      && value.score <= value.question + Number(value.picked !== null)) {
      const { step, question, picked, score } = value;
      return { step, question, picked, score };
    }
  } catch { /* A malformed record opens the first step. */ }
  return initialLessonProgress;
}

export function loadLessonProgress(id: OrganId) {
  try { return parseLessonProgress(localStorage.getItem(lessonProgressKey(id))); }
  catch { return initialLessonProgress; }
}

export function saveLessonProgress(id: OrganId, progress: LessonProgress) {
  try { localStorage.setItem(lessonProgressKey(id), JSON.stringify(progress)); }
  catch { /* The current session can still use the in-memory progress. */ }
}
