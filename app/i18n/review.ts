import { getLocale } from "./config";

const labels = {
  en: ["Continue learning", "Today’s review", "Mistake notebook", "Nothing to review today", "Missed questions will be ready to review the next day.", "Review", "Structure labels", "Find the organ", "Pathway order"],
  zh: ["继续学习", "今日复习", "错题本", "今天没有待复习的题", "答错的题会在次日进入复习。", "复习", "结构标注", "人体定位", "路线排序"],
} as const;

export function getReviewCopy(locale: string) {
  const [resume, today, notebook, none, schedule, practice, structure, map, pathway] = labels[getLocale(locale).code];
  return { resume, today, notebook, none, schedule, practice, kinds: { structure, map, pathway } };
}
