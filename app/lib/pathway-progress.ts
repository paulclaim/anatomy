import { getPathway, type PathwayId } from "../i18n/pathways";

export type PathwayProgress = {
  step: number;
  answers: readonly number[];
  completed: boolean;
};

export const initialPathwayProgress: PathwayProgress = { step: 0, answers: [], completed: false };
export const pathwayProgressKey = (id: PathwayId) => `anatomy-pathway-v1:${id}`;

export function pathwayQuizResult(order: readonly number[], answers: readonly number[]) {
  return answers.length === order.length ? order.every((stop, index) => stop === answers[index]) : null;
}

export function parsePathwayProgress(id: PathwayId, raw: string | null): PathwayProgress | null {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object") return null;
    const { step, answers, completed } = value;
    const { choices, stops, order } = getPathway(id, "en");
    if (!Number.isInteger(step) || step < 0 || step >= stops.length
      || !Array.isArray(answers) || answers.length > choices.length
      || !answers.every((answer) => choices.includes(answer)) || new Set(answers).size !== answers.length
      || typeof completed !== "boolean") return null;
    return { step, answers, completed: completed || pathwayQuizResult(order, answers) === true };
  } catch {
    return null;
  }
}

export function loadPathwayProgress(id: PathwayId) {
  try { return parsePathwayProgress(id, localStorage.getItem(pathwayProgressKey(id))); }
  catch { return null; }
}

export function savePathwayProgress(id: PathwayId, progress: PathwayProgress) {
  const saved = loadPathwayProgress(id);
  const updated = saved?.completed ? { ...progress, completed: true } : progress;
  try { localStorage.setItem(pathwayProgressKey(id), JSON.stringify(updated)); }
  catch { /* Keep the current session usable when browser storage is unavailable. */ }
  return updated;
}
