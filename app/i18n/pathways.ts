import type { OrganId } from "../lib/anatomy-data";
import type { Narration } from "../lib/narration";

export const pathwayIds = ["circulation", "digestion", "senses"] as const;
export type PathwayId = (typeof pathwayIds)[number];

export function isPathwayId(value: unknown): value is PathwayId {
  return pathwayIds.some((id) => id === value);
}

export type PathwayPhase = "low" | "high" | "digest" | "supply" | "sensory" | "motor";
export type PathwayFallbackIcon = "body" | "hand";

type StopMeta = {
  organ: OrganId | null;
  fallbackIcon?: PathwayFallbackIcon;
  phase: PathwayPhase;
};

type StopCopy = {
  name: string;
  detail: string;
};

type LegendItem = {
  phase: PathwayPhase;
  label: string;
};

type PathwayCopy = {
  title: string;
  intro: string;
  routeLabel: string;
  stops: readonly [StopCopy, StopCopy, StopCopy, StopCopy];
  legend: readonly [LegendItem, LegendItem];
  quiz: string;
  prompt: string;
  tryAgain: string;
  source: string;
};

type PathwaySpec = {
  loop: boolean;
  stops: readonly [StopMeta, StopMeta, StopMeta, StopMeta];
  choices: readonly [number, number, number, number];
  order: readonly [number, number, number, number];
  sourceUrl: string;
  zh: PathwayCopy;
  en: PathwayCopy;
};

const pathways: Record<PathwayId, PathwaySpec> = {
  circulation: {
    loop: true,
    stops: [
      { organ: null, fallbackIcon: "body", phase: "low" },
      { organ: "heart", phase: "low" },
      { organ: "lungs", phase: "high" },
      { organ: "heart", phase: "high" },
    ],
    choices: [3, 0, 2, 1],
    order: [1, 2, 3, 0],
    sourceUrl: "https://www.nhlbi.nih.gov/health/heart/blood-flow",
    en: {
      title: "How the heart and lungs work together",
      intro: "Follow one drop of blood from your body, through your lungs, and back again.",
      routeLabel: "Route of the blood",
      stops: [
        {
          name: "Whole body",
          detail: "Your body uses oxygen from the blood. Blood with less oxygen travels back to the right side of the heart.",
        },
        {
          name: "Right side of the heart",
          detail: "Blood enters the right atrium. It moves into the right ventricle, which pumps it to the lungs through the pulmonary artery.",
        },
        {
          name: "Lungs",
          detail: "The blood picks up oxygen from the air you breathe in and gives off carbon dioxide. It returns to the left side of the heart through the pulmonary veins.",
        },
        {
          name: "Left side of the heart",
          detail: "Blood enters the left atrium, then moves into the left ventricle. The left ventricle pumps it through the aorta to the rest of your body.",
        },
      ],
      legend: [
        { phase: "low", label: "Less oxygen" },
        { phase: "high", label: "More oxygen" },
      ],
      quiz: "Put the stops in order",
      prompt: "Start with blood arriving at the right side of the heart. Tap the four stops in order until it reaches the body again.",
      tryAgain: "Check the route and try again.",
      source: "Source · NIH National Heart, Lung, and Blood Institute",
    },
    zh: {
      title: "心脏和肺怎样一起工作",
      intro: "跟着一滴血，从全身出发，穿过心脏和肺，再回到全身。",
      routeLabel: "血液循环路线",
      stops: [
        {
          name: "全身",
          detail: "身体各处用掉血液带来的氧气。含氧较少的血液沿着静脉回到心脏右侧。",
        },
        {
          name: "心脏右侧",
          detail: "血液先进入右心房，再进入右心室。右心室把血液经肺动脉送到肺。",
        },
        {
          name: "肺",
          detail: "血液从吸入的空气中获得氧气，释放二氧化碳，然后经肺静脉回到心脏左侧。",
        },
        {
          name: "心脏左侧",
          detail: "血液先进入左心房，再进入左心室。左心室把血液经主动脉送往全身。",
        },
      ],
      legend: [
        { phase: "low", label: "含氧较少" },
        { phase: "high", label: "含氧较多" },
      ],
      quiz: "给血液经过的地方排序",
      prompt: "从心脏右侧开始，按顺序点击四站，直到血液回到全身。",
      tryAgain: "看看正确路线，再试一次。",
      source: "资料来源 · 美国国家心脏、肺和血液研究所",
    },
  },
  digestion: {
    loop: false,
    stops: [
      { organ: "pancreas", phase: "digest" },
      { organ: "intestine", phase: "digest" },
      { organ: "liver", phase: "supply" },
      { organ: null, fallbackIcon: "body", phase: "supply" },
    ],
    choices: [2, 0, 3, 1],
    order: [0, 1, 2, 3],
    sourceUrl: "https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works",
    en: {
      title: "How the gut, pancreas, and liver handle food",
      intro: "Follow nutrients from a meal as the pancreas, intestines, and liver turn food into fuel for your body.",
      routeLabel: "Route of digestion and nutrients",
      stops: [
        {
          name: "Pancreas sends enzymes",
          detail: "As food enters the small intestine, the pancreas sends digestive enzymes through its duct to break food down and releases insulin to help manage blood sugar.",
        },
        {
          name: "Intestines absorb nutrients",
          detail: "With help from digestive juices, the small intestine breaks down food and absorbs most nutrients into the blood, while the large intestine absorbs water.",
        },
        {
          name: "Liver processes and stores",
          detail: "Nutrient-rich blood travels through the portal vein to the liver, which processes nutrients, stores extra glucose as glycogen, and makes bile.",
        },
        {
          name: "Whole body gets fuel",
          detail: "Processed glucose and nutrients travel in the blood to fuel cells across your body, and the liver releases stored glycogen whenever energy is needed.",
        },
      ],
      legend: [
        { phase: "digest", label: "Break down and absorb" },
        { phase: "supply", label: "Process and supply" },
      ],
      quiz: "Put the steps in order",
      prompt: "After a meal, how does your body turn food into fuel for your cells? Tap the four steps in order.",
      tryAgain: "Check the order and try again.",
      source: "Source · NIH National Institute of Diabetes and Digestive and Kidney Diseases",
    },
    zh: {
      title: "肠、胰腺和肝脏怎样处理营养",
      intro: "跟着一顿饭里的养分，看胰腺、肠道和肝脏怎样接力把食物变成全身可用的能量。",
      routeLabel: "营养消化与输送路线",
      stops: [
        {
          name: "胰腺送出消化酶",
          detail: "食物进入小肠后，胰腺通过胰管送出消化酶帮助分解食物，同时分泌胰岛素参与调节血糖。",
        },
        {
          name: "肠道分解与吸收",
          detail: "小肠在消化液帮助下分解食物，通过肠绒毛把大部分养分吸收进血液；大肠继续回收水分。",
        },
        {
          name: "肝脏加工与储存",
          detail: "富含养分的血液经门静脉先进入肝脏。肝脏整理营养，把一部分葡萄糖储存为糖原，还制造帮助消化的胆汁。",
        },
        {
          name: "全身获得能量",
          detail: "处理好的葡萄糖和养分随血液送往全身细胞提供能量；身体需要时，肝脏再释放储存的糖原。",
        },
      ],
      legend: [
        { phase: "digest", label: "分解与吸收" },
        { phase: "supply", label: "加工与供能" },
      ],
      quiz: "给营养经过的步骤排序",
      prompt: "进食后，身体怎样把食物变成全身可用的能量？按先后顺序点击四步。",
      tryAgain: "看看正确顺序，再试一次。",
      source: "资料来源 · 美国国家糖尿病、消化和肾脏疾病研究所",
    },
  },
  senses: {
    loop: false,
    stops: [
      { organ: "eyeball", phase: "sensory" },
      { organ: "brain", phase: "motor" },
      { organ: "skin", phase: "sensory" },
      { organ: null, fallbackIcon: "hand", phase: "motor" },
    ],
    choices: [2, 0, 3, 1],
    order: [0, 1, 2, 3],
    sourceUrl: "https://www.ninds.nih.gov/health-information/public-education/brain-basics",
    en: {
      title: "How the eyes, skin, and brain guide action",
      intro: "Imagine spotting a cup on a table and picking it up—trace how your eyes, brain, and skin pass signals back and forth.",
      routeLabel: "Route of sensory and motor signals",
      stops: [
        {
          name: "Eyes capture light",
          detail: "The cornea and lens focus light from the cup, and the retina turns it into nerve signals sent along the optic nerve to the brain.",
        },
        {
          name: "Brain plans the reach",
          detail: "Your brain recognizes what you see. The frontal lobe plans the reach and works with the cerebellum to guide your arm muscles.",
        },
        {
          name: "Skin senses touch",
          detail: "As your fingers touch the cup, receptors in the dermis send touch and temperature signals back to the brain.",
        },
        {
          name: "Grip adjusts smoothly",
          detail: "The parietal lobe combines that touch feedback so your brain can fine-tune your muscles and hold the cup steady.",
        },
      ],
      legend: [
        { phase: "sensory", label: "Sensory signals in" },
        { phase: "motor", label: "Motor commands out" },
      ],
      quiz: "Put the steps in order",
      prompt: "When you spot a cup on a table and pick it up steadily, how do the signals travel? Tap the four steps in order.",
      tryAgain: "Check the order and try again.",
      source: "Source · NIH National Institute of Neurological Disorders and Stroke",
    },
    zh: {
      title: "眼、皮肤和大脑怎样配合行动",
      intro: "想象你看见桌上的水杯并伸手端起它——看看眼睛、大脑和皮肤怎样来回传递信号。",
      routeLabel: "感觉与行动信号路线",
      stops: [
        {
          name: "眼睛捕捉光线",
          detail: "角膜和晶状体聚焦水杯反射的光线，视网膜把光转成神经信号，经视神经传给大脑。",
        },
        {
          name: "大脑规划伸手",
          detail: "大脑识别看到的画面，额叶制定动作计划，与小脑配合向手臂肌肉发出伸手指令。",
        },
        {
          name: "皮肤感知触碰",
          detail: "手指碰到杯壁时，真皮里的感受器立刻把触觉与冷热信号传回大脑。",
        },
        {
          name: "稳稳调整动作",
          detail: "大脑顶叶整合触觉反馈，指挥手部肌肉调整握力，把水杯稳稳端起来。",
        },
      ],
      legend: [
        { phase: "sensory", label: "感觉信号传入" },
        { phase: "motor", label: "运动指令传出" },
      ],
      quiz: "给信号传递的步骤排序",
      prompt: "当你看见桌上的水杯并伸手拿稳它时，信号是怎样接力传递的？按先后顺序点击四步。",
      tryAgain: "看看正确顺序，再试一次。",
      source: "资料来源 · 美国国家神经疾病和中风研究所",
    },
  },
};

export function getPathway(id: PathwayId, locale: string) {
  const spec = pathways[id];
  const isZh = locale === "zh";
  const copy = isZh ? spec.zh : spec.en;
  return {
    id,
    contentLang: isZh ? "zh" : "en",
    speechLang: isZh ? "zh-CN" : "en-US",
    loop: spec.loop,
    choices: spec.choices,
    order: spec.order,
    sourceUrl: spec.sourceUrl,
    ...copy,
    stops: spec.stops.map((meta, index) => ({ ...meta, ...copy.stops[index] })),
  } as const;
}

export function pathwayStopNarration(id: PathwayId, locale: string, stopIndex: number): Narration {
  const pathway = getPathway(id, locale);
  const stop = pathway.stops[stopIndex] ?? pathway.stops[0];
  const separator = pathway.contentLang === "zh" ? "。 " : ". ";
  return {
    id: `pathway:${id}:stop:${stopIndex}`,
    kind: "lesson",
    title: stop.name,
    text: `${stop.name}${separator}${stop.detail}`,
    lang: pathway.speechLang,
  };
}

export function pathwayQuizNarration(id: PathwayId, locale: string): Narration {
  const pathway = getPathway(id, locale);
  const options = pathway.choices
    .map((stopIndex, position) => `${position + 1}: ${pathway.stops[stopIndex].name}`)
    .join(pathway.contentLang === "zh" ? "；" : ". ");
  return {
    id: `pathway:${id}:quiz`,
    kind: "quiz",
    title: pathway.quiz,
    text: `${pathway.prompt} ${options}`,
    lang: pathway.speechLang,
  };
}

export function pathwayFeedbackNarration(id: PathwayId, locale: string, correct: boolean): Narration {
  const pathway = getPathway(id, locale);
  const isZh = pathway.contentLang === "zh";
  const title = correct ? (isZh ? "回答正确！" : "Correct!") : (isZh ? "再想想。" : "Not quite.");
  const route = pathway.order.map((index) => pathway.stops[index].name).join(isZh ? "，再到" : ", then ");
  return {
    id: `pathway:${id}:feedback:${correct ? "correct" : "wrong"}`,
    kind: "feedback",
    title,
    text: correct ? title : `${title} ${pathway.tryAgain} ${route}`,
    lang: pathway.speechLang,
  };
}
