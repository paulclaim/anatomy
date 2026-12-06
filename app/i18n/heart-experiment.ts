import type { Narration } from "../lib/narration";

const ACTIVITY_BPM = {
  rest: 65,
  walk: 92,
  run: 136,
} as const;

const content = {
  zh: {
    lang: "zh",
    speechLang: "zh-CN",
    title: "咚咚心跳小实验",
    back: "返回心脏课程",
    question: "踢球奔跑的时候，心脏会跳得比安静睡觉时更快还是更慢？",
    prediction: {
      faster: "跳得更快",
      slower: "跳得更慢",
    },
    startHint: "先选一个预测，再点一点下面三种活动，看看红心怎么跳、血管里的氧气小红点怎么跑。",
    observeHint: "点点“安静睡觉”“开心散步”和“踢球奔跑”，对比心跳变化；切换到“踢球奔跑”来揭晓答案！",
    activityGroupLabel: "选择身体活动状态",
    levels: {
      rest: {
        label: "安静睡觉",
        shortLabel: "睡觉",
        summary: "身体休息，耗氧少",
        detail: "安静睡觉时肌肉耗氧很少，心脏放慢节奏，悠闲而平稳地跳动。",
      },
      walk: {
        label: "开心散步",
        shortLabel: "散步",
        summary: "轻快活动，供氧变多",
        detail: "开心散步时腿部肌肉开始出力，心脏会加快一点跳动，沿血管送出更多氧气。",
      },
      run: {
        label: "踢球奔跑",
        shortLabel: "奔跑",
        summary: "全力奔跑，火速供氧",
        detail: "踢球奔跑时肌肉急需大量氧气和能量，心脏“咚咚咚”飞快泵血，肺也大口吸气来帮忙。",
      },
    },
    bpmDisplay: "每分钟跳动 {bpm} 次",
    bpmShort: "{bpm} 次/分",
    bpmCaption: "当前心率",
    oxygenLegend: "氧气小红点流速",
    soundToggleLabel: "心跳节拍声",
    soundOn: "开",
    soundOff: "关",
    soundHint: "选好活动后，节拍声会跟着心脏节奏一起“咚-咚”响",
    diagram: "中央红心随活动强度律动，并推动环绕血管中的氧气小红点流动的动态示意图",
    feedback: {
      faster: "猜对了！踢球奔跑时，心脏跳得比安静睡觉时快得多。",
      slower: "再看一看，踢球奔跑时，心脏其实跳得比安静睡觉时更快。",
    },
    explanation: "心脏就像一个不知疲倦的小水泵，把带氧气的血液送往全身。运动越激烈，肌肉需要越多氧气，心脏就要跳得更快、更有力来及时送货。",
    route: "看看加速信号怎么走",
    stops: [
      {
        name: "腿部肌肉",
        detail: "踢球奔跑时，腿部肌肉不断收缩发力，需要比休息时更多的氧气。",
      },
      {
        name: "大脑与神经",
        detail: "大脑和神经感受到身体需要更多氧气，立刻发出“加快心跳”的加速信号。",
      },
      {
        name: "心脏与肺",
        detail: "心脏“咚咚”快跳泵血，肺也大口呼吸吸进新鲜氧气，一起飞速送往全身。",
      },
    ],
    source: "NIH NHLBI · 心脏如何工作",
    sourceUrl: "https://www.nhlbi.nih.gov/health/heart/how-the-heart-works",
    retry: "再做一次",
  },
  en: {
    lang: "en",
    speechLang: "en-US",
    title: "Heartbeat & exercise lab",
    back: "Back to the heart lesson",
    question: "When you run and play soccer, does your heart beat faster or slower than when you sleep?",
    prediction: {
      faster: "Beat faster",
      slower: "Beat slower",
    },
    startHint: "Make a prediction first, then tap the three activities below to watch the heart beat and oxygen dots move.",
    observeHint: "Tap Sleeping, Walking, and Running to compare the heart rate—switch to Running to reveal the answer!",
    activityGroupLabel: "Choose an activity level",
    levels: {
      rest: {
        label: "Sleeping",
        shortLabel: "Sleep",
        summary: "Resting quietly",
        detail: "While you sleep, your muscles need very little oxygen, so your heart slows to a calm, steady rhythm.",
      },
      walk: {
        label: "Walking",
        shortLabel: "Walk",
        summary: "Gentle movement",
        detail: "When you go for a walk, your leg muscles work harder, so your heart beats faster to deliver extra oxygen.",
      },
      run: {
        label: "Running",
        shortLabel: "Run",
        summary: "Full-speed play",
        detail: "When you run and kick a ball, your muscles need lots of oxygen quickly, so your heart pumps rapidly while your lungs breathe deeper.",
      },
    },
    bpmDisplay: "{bpm} beats per minute",
    bpmShort: "{bpm} BPM",
    bpmCaption: "Current heart rate",
    oxygenLegend: "Oxygen dot flow",
    soundToggleLabel: "Heartbeat sound",
    soundOn: "On",
    soundOff: "Off",
    soundHint: "After you interact, hear a gentle lub-dub beat matching the heart rate",
    diagram: "Animated diagram showing the heart beating faster with activity and pushing oxygen dots through surrounding blood vessels",
    feedback: {
      faster: "You got it! Your heart beats much faster when you run than when you sleep.",
      slower: "Look closely—when you run, your heart actually beats faster than when you sleep.",
    },
    explanation: "Your heart works like a tireless pump sending oxygen-rich blood everywhere. The harder your body moves, the more oxygen your muscles need, so your heart speeds up to deliver supplies on time.",
    route: "Follow the speed-up signal",
    stops: [
      {
        name: "Leg muscles",
        detail: "During running and soccer, leg muscles contract hard and need much more oxygen than at rest.",
      },
      {
        name: "Brain & nerves",
        detail: "Your brain and nerves sense the rising oxygen demand and send a signal telling the heart to speed up.",
      },
      {
        name: "Heart & lungs",
        detail: "Your heart beats rapidly to pump blood while your lungs take deeper breaths to load fresh oxygen.",
      },
    ],
    source: "NIH NHLBI · How the Heart Works",
    sourceUrl: "https://www.nhlbi.nih.gov/health/heart/how-the-heart-works",
    retry: "Try again",
  },
};

export function getHeartExperiment(locale: string) {
  return locale === "zh" ? content.zh : content.en;
}

export type HeartExperimentCopy = ReturnType<typeof getHeartExperiment>;
export type HeartPrediction = keyof HeartExperimentCopy["prediction"];
export type HeartActivityLevel = keyof HeartExperimentCopy["levels"];

export type HeartActivityMetrics = {
  bpm: number;
  beatDurationMs: number;
  oxygenSpeed: number;
};

export function heartActivityMetrics(level: HeartActivityLevel): HeartActivityMetrics {
  const bpm = ACTIVITY_BPM[level];
  const beatDurationMs = Math.round(60000 / bpm);
  const oxygenSpeed = Number((bpm / ACTIVITY_BPM.rest).toFixed(2));
  return { bpm, beatDurationMs, oxygenSpeed };
}

export function formatHeartBpm(copy: HeartExperimentCopy, bpm: number): string {
  return copy.bpmDisplay.replace("{bpm}", String(bpm));
}

export function formatHeartBpmShort(copy: HeartExperimentCopy, bpm: number): string {
  return copy.bpmShort.replace("{bpm}", String(bpm));
}

export function heartQuestionNarration(copy: HeartExperimentCopy): Narration {
  return {
    id: "experiment:heart:question",
    kind: "quiz",
    lang: copy.speechLang,
    title: copy.title,
    text: `${copy.question} ${copy.startHint}`,
  };
}

export function heartFeedbackNarration(copy: HeartExperimentCopy, prediction: HeartPrediction): Narration {
  return {
    id: "experiment:heart:feedback",
    kind: "feedback",
    lang: copy.speechLang,
    title: copy.feedback[prediction],
    text: `${copy.feedback[prediction]} ${copy.explanation}`,
  };
}

export function heartLevelNarration(copy: HeartExperimentCopy, level: HeartActivityLevel): Narration {
  const info = copy.levels[level];
  const { bpm } = heartActivityMetrics(level);
  const bpmText = formatHeartBpm(copy, bpm);
  const separator = copy.lang === "zh" ? "，" : ", ";
  const endPunctuation = copy.lang === "zh" ? "。" : ". ";
  return {
    id: `experiment:heart:level:${level}`,
    kind: "lesson",
    lang: copy.speechLang,
    title: `${info.label} · ${bpmText}`,
    text: `${info.label}${separator}${bpmText}${endPunctuation}${info.detail}`,
  };
}
