import { getLocale } from "./config";

export type ScaleComparisonCopy = {
  lang: "en" | "zh";
  viewModeLabel: string;
  trueScaleTab: string;
  artworkTab: string;
  fistToggle: string;
  fistShort: string;
  scaleBarLabel: string;
  approxCm: string;
  ratioSummary: string;
  similarSummary: string;
  magnifiedBadge: string;
  coiledNote: string;
  skinNote: string;
};

const en: ScaleComparisonCopy = {
  lang: "en",
  viewModeLabel: "Comparison view",
  trueScaleTab: "True scale",
  artworkTab: "Paired illustration",
  fistToggle: "Adult fist (10 cm)",
  fistShort: "Adult fist",
  scaleBarLabel: "{cm} cm scale",
  approxCm: "~{cm} cm",
  ratioSummary: "{larger} is about {times}× the span of {smaller}",
  similarSummary: "{first} and {second} have a similar overall span",
  magnifiedBadge: "Magnified preview (actual scale below)",
  coiledNote: "Shown coiled in the abdomen (~32 cm across); unfolds to 6–7 m.",
  skinNote: "Span shows total adult skin spread flat (~2 m²); artwork is a magnified tissue block.",
};

const zh: ScaleComparisonCopy = {
  lang: "zh",
  viewModeLabel: "对比视图",
  trueScaleTab: "真实比例",
  artworkTab: "艺术合图",
  fistToggle: "成人拳头参照（10 厘米）",
  fistShort: "成人拳头",
  scaleBarLabel: "{cm} 厘米标尺",
  approxCm: "约 {cm} 厘米",
  ratioSummary: "{larger}的尺度约为{smaller}的 {times} 倍",
  similarSummary: "{first}与{second}的整体尺度相近",
  magnifiedBadge: "放大预览（下方为真实比例）",
  coiledNote: "图中为腹腔内盘曲状态（宽约 32 厘米），完全展开长约 6–7 米。",
  skinNote: "比例尺展示成人全身皮肤摊开尺度（约 2 平方米），插图为局部显微组织块。",
};

export function getScaleComparisonCopy(locale: string): ScaleComparisonCopy {
  return getLocale(locale).code === "zh" ? zh : en;
}
