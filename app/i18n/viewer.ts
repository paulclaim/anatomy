import { getLocale } from "./config";

const copy = {
  en: ["The 3D model could not load. You can keep learning in 2D.", "Retry 3D", "Heart cross-section", "Select a numbered marker on the diagram.", "Which description matches this structure?", "Correct answer: {label}"],
  zh: ["3D 模型加载失败，可以继续使用 2D 学习。", "重试 3D", "心脏剖面图", "在图上选择一个编号圆点。", "哪项描述符合这个结构？", "正确答案：{label}"],
} satisfies Record<string, readonly [string, string, string, string, string, string]>;

export function getViewerCopy(locale: string) {
  const [modelError, retryModel, heartDiagram, diagramHint, descriptionHint, correctAnswer] = copy[getLocale(locale).code];
  return { modelError, retryModel, heartDiagram, diagramHint, descriptionHint, correctAnswer };
}

export type ViewerCopy = ReturnType<typeof getViewerCopy>;

const illustratedLabels = {
  en: "2D illustration",
  zh: "2D 插图",
} as const;

export function getIllustratedLabel(locale: string) {
  return illustratedLabels[getLocale(locale).code];
}
