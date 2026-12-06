import { getLocale } from "./config";
import type { Organ } from "./merge";
import { format, type UiDictionary } from "./types";
import type { Narration } from "../lib/narration";

const labels = {
  en: ["Body map", "Front", "Back", "Find the organ", "Pick a marker for {organ}. You can turn the body around.", "Marker {number}", "Try another marker."],
  zh: ["人体地图", "正面", "背面", "找器官", "找出{organ}的位置，也可以把人体翻到另一面。", "标记 {number}", "再找找，试试另一个标记。"],
} as const;

const results = {
  en: ["Correct on the first try: {score} of {total}", "Organs to practice", "Retry missed organs", "Retry all questions"],
  zh: ["首次答对 {score} / {total} 题", "需要再练的器官", "只练错题", "重做全部"],
} satisfies Record<keyof typeof labels, [firstTryScore: string, missed: string, retryMissed: string, retryAll: string]>;

const progress = {
  en: ["Resume practice", "Pause practice", "Last result"],
  zh: ["继续练习", "暂停练习", "上次成绩"],
} satisfies Record<keyof typeof labels, [resume: string, pause: string, lastResult: string]>;

const speakPrompts = {
  en: "Point to the {organ} on the body map.",
  zh: "请在人体地图上指出：{organ}",
} satisfies Record<keyof typeof labels, string>;

export function getBodyMapCopy(locale: string) {
  const { code, intl } = getLocale(locale);
  const [title, front, back, quiz, prompt, marker, tryAgain] = labels[code];
  const [firstTryScore, missed, retryMissed, retryAll] = results[code];
  const [resume, pause, lastResult] = progress[code];
  const speakPrompt = speakPrompts[code];
  const speechLang = intl.replace("_", "-");
  return {
    title, front, back, quiz, prompt, marker, tryAgain,
    firstTryScore, missed, retryMissed, retryAll, resume, pause, lastResult,
    speakPrompt, speechLang,
  };
}

export function bodyMapOrganNarration(organ: Organ, locale: string, childrenMode = false): Narration {
  const copy = getBodyMapCopy(locale);
  const sep = locale === "zh" ? "。 " : ". ";
  const summary = childrenMode && organ.childDescription ? organ.childDescription : organ.description;
  return {
    id: `body-map:organ:${organ.id}`,
    kind: "organ",
    title: organ.name,
    text: `${organ.name}${sep}${summary}`,
    lang: copy.speechLang,
  };
}

export function bodyMapQuizNarration(organ: Organ, locale: string): Narration {
  const copy = getBodyMapCopy(locale);
  return {
    id: `body-map:quiz:${organ.id}`,
    kind: "quiz",
    title: copy.quiz,
    text: format(copy.speakPrompt, { organ: organ.name }),
    lang: copy.speechLang,
  };
}

export function bodyMapFeedbackNarration(
  organ: Organ,
  locale: string,
  t: UiDictionary,
  correct: boolean,
  revealed = false,
): Narration {
  const copy = getBodyMapCopy(locale);
  const sep = locale === "zh" ? "。 " : ". ";
  const title = correct ? t.quiz.correct : t.quiz.wrong;
  const detail = correct ? organ.name : revealed ? format(t.quiz.answer, { label: organ.name }) : copy.tryAgain;
  return {
    id: `body-map:feedback:${organ.id}:${correct ? "ok" : "no"}`,
    kind: "feedback",
    title,
    text: `${title}${sep}${detail}`,
    lang: copy.speechLang,
  };
}
