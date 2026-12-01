import type { Narration } from "../lib/narration";

const content = {
  zh: {
    lang: "zh",
    speechLang: "zh-CN",
    title: "瞳孔小实验",
    back: "返回眼球课程",
    question: "光线变亮，瞳孔会变大还是变小？",
    prediction: { larger: "变大", smaller: "变小" },
    startHint: "先选一个答案，再调亮光线，观察眼睛中央的黑圆。",
    observeHint: "把滑杆调到最亮，再调暗，对比眼睛中央的黑圆。",
    light: "光线亮度",
    dim: "暗",
    bright: "亮",
    diagram: "眼睛正面示意图",
    feedback: {
      larger: "看一看，亮处的黑圆变小了。",
      smaller: "猜对了，亮处的黑圆变小了。",
    },
    explanation: "这个黑圆叫瞳孔，是光进入眼睛的开口。光线变亮时，瞳孔会缩小，限制进入眼睛的光量。",
    route: "看看信号怎么走",
    stops: [
      { name: "视网膜", detail: "眼睛后面的视网膜感受到光线变亮。" },
      { name: "脑干", detail: "信号沿视神经到达脑干的中脑，中脑发出缩小瞳孔的指令。" },
      { name: "虹膜", detail: "指令沿神经到达虹膜，虹膜里的肌肉收缩，把瞳孔缩小。" },
    ],
    source: "瞳孔对光反射参考资料",
    retry: "再做一次",
  },
  en: {
    lang: "en",
    speechLang: "en-US",
    title: "Pupil experiment",
    back: "Back to the eye lesson",
    question: "Will the pupil get bigger or smaller in bright light?",
    prediction: { larger: "Bigger", smaller: "Smaller" },
    startHint: "Make a prediction, then turn up the light and watch the dark circle in the eye.",
    observeHint: "Slide all the way to Bright, then back to Dim to compare the dark circle.",
    light: "Light level",
    dim: "Dim",
    bright: "Bright",
    diagram: "Front view of the eye",
    feedback: {
      larger: "Look closely. The dark circle got smaller in bright light.",
      smaller: "You got it. The dark circle got smaller in bright light.",
    },
    explanation: "The dark circle is the pupil. It gets smaller in bright light, so less light enters the eye.",
    route: "Follow the signal",
    stops: [
      { name: "Retina", detail: "The retina at the back of the eye senses the brighter light." },
      { name: "Brainstem", detail: "The optic nerve carries the signal to the midbrain, part of the brainstem. The midbrain sends a signal back to the eye." },
      { name: "Iris", detail: "The signal travels along nerves to the iris. A muscle in the iris squeezes the pupil smaller." },
    ],
    source: "Read about the pupil light reflex",
    retry: "Try again",
  },
};

export function getPupilExperiment(locale: string) {
  return locale === "zh" ? content.zh : content.en;
}

export type PupilExperimentCopy = ReturnType<typeof getPupilExperiment>;
export type PupilPrediction = keyof PupilExperimentCopy["prediction"];

export function pupilQuestionNarration(copy: PupilExperimentCopy): Narration {
  return {
    id: "experiment:pupil:question", kind: "quiz", lang: copy.speechLang,
    title: copy.title, text: `${copy.question} ${copy.startHint}`,
  };
}

export function pupilFeedbackNarration(copy: PupilExperimentCopy, prediction: PupilPrediction): Narration {
  return {
    id: "experiment:pupil:feedback", kind: "feedback", lang: copy.speechLang,
    title: copy.feedback[prediction], text: `${copy.feedback[prediction]} ${copy.explanation}`,
  };
}
