import type { Narration } from "../lib/narration";

const content = {
  zh: {
    lang: "zh",
    speechLang: "zh-CN",
    title: "耳朵听觉小实验",
    back: "返回耳课程",
    question: "声音变高时，耳蜗里共鸣的位置会靠近入口还是靠近螺旋中心？",
    prediction: {
      base: "靠近入口（底端）",
      apex: "靠近螺旋中心（顶端）",
    },
    startHint: "先选一个预测，再把音调滑到高音，观察鼓膜、听小骨和耳蜗里的亮斑位置。",
    observeHint: "把音调滑到“高音”，再拉回“低音”，对比耳蜗里亮起的位置变化；也可以调节音量感受振幅大小。",
    pitch: "声音音调（频率）",
    lowPitch: "低音（大鼓）",
    highPitch: "高音（哨声）",
    loudness: "声音音量（振幅）",
    soft: "轻声",
    loud: "响亮",
    soundOn: "声音已开启",
    soundOff: "声音已关闭",
    previewTone: "试听当前声音",
    diagram: "声波经过外耳道振动鼓膜与听小骨，并在耳蜗不同位置产生共鸣的示意图",
    zoneLabel: {
      low: "低音区 · 螺旋中心（顶端）共鸣",
      mid: "中音区 · 耳蜗中段共鸣",
      high: "高音区 · 耳蜗入口（底端）共鸣",
    },
    partLabels: {
      eardrum: "鼓膜",
      ossicles: "听小骨",
      cochlea: "耳蜗",
      base: "入口底端",
      apex: "中心顶端",
    },
    feedback: {
      base: "猜对了！高音在靠近入口的耳蜗底端产生共鸣。",
      apex: "再看一看，高音时亮斑停在了靠近入口的底端，而不是中心。",
    },
    explanation: "耳蜗底端（靠近入口）比较硬而窄，专门对高音产生共鸣；越往螺旋中心（顶端）越宽而软，低音的波动可以传到这里。音量越大，鼓膜和听小骨的振动幅度也越大。",
    route: "看看声波怎么变成声音",
    stops: [
      { name: "鼓膜", detail: "声波进入耳道撞击鼓膜，音调越高振动越快，音量越大振幅越大。" },
      { name: "听小骨", detail: "锤骨、砧骨和镫骨组成精密杠杆，把鼓膜的振动放大后推向耳蜗入口。" },
      { name: "耳蜗与听神经", detail: "耳蜗内的液体把高频留在底端、把低频送到顶端，毛细胞将振动转为神经信号传往大脑。" },
    ],
    source: "NIH · 我们是怎样听见声音的",
    retry: "再做一次",
  },
  en: {
    lang: "en",
    speechLang: "en-US",
    title: "Hearing and cochlea lab",
    back: "Back to the ear lesson",
    question: "When a sound gets higher in pitch, does the cochlea respond near its entrance (base) or near the center tip (apex)?",
    prediction: {
      base: "Near the entrance (base)",
      apex: "Near the center tip (apex)",
    },
    startHint: "Pick a prediction first, then slide Pitch up to High and watch the eardrum, tiny bones, and the glowing spot in the cochlea.",
    observeHint: "Slide from Low to High pitch to watch the glowing spot move; adjust Loudness to see how strongly the eardrum vibrates.",
    pitch: "Pitch (frequency)",
    lowPitch: "Low (drum)",
    highPitch: "High (whistle)",
    loudness: "Loudness (amplitude)",
    soft: "Soft",
    loud: "Loud",
    soundOn: "Sound on",
    soundOff: "Sound off",
    previewTone: "Play current tone",
    diagram: "Diagram showing sound waves vibrating the eardrum and ossicles, then exciting different places along the spiral cochlea",
    zoneLabel: {
      low: "Low pitch · Center tip (apex) responds",
      mid: "Mid pitch · Middle spiral responds",
      high: "High pitch · Entrance (base) responds",
    },
    partLabels: {
      eardrum: "Eardrum",
      ossicles: "Ossicles",
      cochlea: "Cochlea",
      base: "Base",
      apex: "Apex",
    },
    feedback: {
      base: "Spot on! High-pitched sounds resonate right near the cochlear entrance (base).",
      apex: "Look closely—at high pitch, the glowing spot sits near the entrance (base), not the center tip.",
    },
    explanation: "The base near the entrance is narrow and stiff, so it vibrates best with high pitches. Deeper along the spiral toward the apex, the membrane is wider and softer, letting low pitches travel all the way to the center.",
    route: "Follow the sound signal",
    stops: [
      { name: "Eardrum", detail: "Sound waves funnel down the ear canal and vibrate the eardrum—faster for high pitch, wider for loud sounds." },
      { name: "Ossicles", detail: "Three tiny ear bones act like levers, boosting the vibrations and tapping the window into the cochlea." },
      { name: "Cochlea & nerve", detail: "Fluid ripples peak at the base for high pitches and at the apex for low pitches, triggering hair cells to signal the brain." },
    ],
    source: "NIH NIDCD · How do we hear?",
    retry: "Try again",
  },
};

export function getEarExperiment(locale: string) {
  return locale === "zh" ? content.zh : content.en;
}

export type EarExperimentCopy = ReturnType<typeof getEarExperiment>;
export type EarPrediction = keyof EarExperimentCopy["prediction"];

export function earQuestionNarration(copy: EarExperimentCopy): Narration {
  return {
    id: "experiment:ear:question",
    kind: "quiz",
    lang: copy.speechLang,
    title: copy.title,
    text: `${copy.question} ${copy.startHint}`,
  };
}

export function earFeedbackNarration(copy: EarExperimentCopy, prediction: EarPrediction): Narration {
  return {
    id: "experiment:ear:feedback",
    kind: "feedback",
    lang: copy.speechLang,
    title: copy.feedback[prediction],
    text: `${copy.feedback[prediction]} ${copy.explanation}`,
  };
}

/** Maps pitch [0..100] to normalized spiral position u [0=base/entrance .. 1=apex/center]. */
export function cochleaResonancePosition(pitch: number): number {
  const clamped = Math.min(100, Math.max(0, pitch));
  return 0.9 - 0.82 * (clamped / 100);
}

/** Returns point (x, y) along a 2.15-turn spiral cochlea centered at (334, 116). */
export function cochleaSpiralPoint(u: number): { x: number; y: number } {
  const clamped = Math.min(1, Math.max(0, u));
  const turns = 2.15;
  const startAngle = Math.PI;
  const angle = startAngle + clamped * turns * Math.PI * 2;
  const radius = 64 * (1 - 0.82 * clamped);
  return {
    x: 334 + Math.cos(angle) * radius,
    y: 116 + Math.sin(angle) * radius,
  };
}
