import { getLocale } from "./config";

const translations = {
  en: ["Learner profile", "Display name", "Save profile", "Completed lessons", "Save {organ} to favorites", "Remove {organ} from favorites", "No saved organs yet.", "Replay from the beginning", "Numbered choices match the markers. Focus the model and use arrow keys to rotate, then use Tab and Enter to answer."],
  zh: ["学习者档案", "显示名称", "保存档案", "已完成课程", "收藏{organ}", "取消收藏{organ}", "暂无收藏的器官。", "从头播放", "选项编号与模型上的圆点对应。在模型上用方向键旋转，再用 Tab 选择编号，按 Enter 作答。"],
} satisfies Record<string, readonly [string, string, string, string, string, string, string, string, string]>;

export function getInteractionCopy(locale: string) {
  const [profile, displayName, saveProfile, completed, addFavorite, removeFavorite, emptyFavorites, replayAnimation, keyboardHint] =
    translations[getLocale(locale).code];
  return { profile, displayName, saveProfile, completed, addFavorite, removeFavorite, emptyFavorites, replayAnimation, keyboardHint };
}

export type InteractionCopy = ReturnType<typeof getInteractionCopy>;
