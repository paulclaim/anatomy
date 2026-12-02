import type { OrganId } from "../lib/anatomy-data";
import type { Narration } from "../lib/narration";

export const pathwayIds = ["circulation", "digestion", "senses", "kidney-filtration", "blood-sugar", "cooling"] as const;
export type PathwayId = (typeof pathwayIds)[number];

export function isPathwayId(value: unknown): value is PathwayId {
  return pathwayIds.some((id) => id === value);
}

export type PathwayPhase = "low" | "high" | "digest" | "supply" | "sensory" | "motor" | "blood" | "urine" | "signal" | "response";
export type PathwayFallbackIcon = "body" | "hand" | "drop";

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
          detail: "Glucose and other nutrients travel in the blood to cells across your body. Between meals, the liver can break down stored glycogen and release glucose into the blood.",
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
          detail: "葡萄糖等养分随血液送往全身细胞。两餐之间，肝脏可以把储存的糖原分解成葡萄糖，再释放到血液中。",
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
  "kidney-filtration": {
    loop: false,
    stops: [
      { organ: "heart", phase: "blood" },
      { organ: "kidneys", phase: "blood" },
      { organ: "kidneys", phase: "urine" },
      { organ: null, fallbackIcon: "drop", phase: "urine" },
    ],
    choices: [2, 3, 0, 1],
    order: [0, 1, 2, 3],
    sourceUrl: "https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work",
    en: {
      title: "How blood flow helps your kidneys make urine",
      intro: "Follow blood from your heart to your kidneys and see how some of its water and waste become urine.",
      routeLabel: "From blood flow to urine formation",
      stops: [
        {
          name: "Heart pumps blood",
          detail: "The heart pumps blood into the aorta. Some of that blood travels through the renal arteries to the kidneys, carrying water, nutrients, and waste.",
        },
        {
          name: "Kidneys filter blood",
          detail: "Tiny clusters of blood vessels called glomeruli let water and small dissolved substances through. Blood cells and most proteins stay in the bloodstream.",
        },
        {
          name: "Tubules take back water",
          detail: "As the filtered fluid passes through the kidney tubules, most of its water and useful substances such as glucose return to the blood. Blood leaves the kidneys through the renal veins and flows back toward the heart.",
        },
        {
          name: "Urine reaches the bladder",
          detail: "The fluid left behind contains waste and extra water. It becomes urine and travels through tubes called ureters to the bladder, which stores it until you pee.",
        },
      ],
      legend: [
        { phase: "blood", label: "Blood flow and filtration" },
        { phase: "urine", label: "Processing fluid to make urine" },
      ],
      quiz: "Put the steps in order",
      prompt: "Start with the heart pumping blood. Which steps lead from there to urine reaching the bladder?",
      tryAgain: "Check the order and try again.",
      source: "Source · NIH National Institute of Diabetes and Digestive and Kidney Diseases",
    },
    zh: {
      title: "心脏和肾脏怎样配合过滤血液",
      intro: "跟着血液从心脏到肾脏，看看多余的水和废物怎样变成尿液。",
      routeLabel: "从血液流动到尿液形成",
      stops: [
        {
          name: "心脏泵出血液",
          detail: "心脏把血液泵入主动脉，其中一部分经肾动脉流到肾脏。血液带着水、养分，也带着身体产生的废物。",
        },
        {
          name: "肾小球过滤",
          detail: "肾脏里的肾小球是一团团细小的血管。水和一些溶在水里的小分子可以滤出去，血细胞和大部分蛋白质仍留在血液里。",
        },
        {
          name: "肾小管回收水分",
          detail: "滤出的液体流过肾小管时，大部分水和葡萄糖等有用物质回到血液里。血液经肾静脉离开肾脏，流回心脏。",
        },
        {
          name: "尿液流入膀胱",
          detail: "剩下的液体含有废物和多余的水，形成尿液。尿液沿着输尿管流进膀胱，暂时存在那里，等排尿时再离开身体。",
        },
      ],
      legend: [
        { phase: "blood", label: "血液流动与过滤" },
        { phase: "urine", label: "处理滤液并形成尿液" },
      ],
      quiz: "给尿液形成的步骤排序",
      prompt: "从心脏泵出血液开始，到尿液进入膀胱，依次点击四个步骤。",
      tryAgain: "看看正确顺序，再试一次。",
      source: "资料来源 · 美国国家糖尿病、消化和肾脏疾病研究所",
    },
  },
  "blood-sugar": {
    loop: false,
    stops: [
      { organ: null, fallbackIcon: "drop", phase: "signal" },
      { organ: "pancreas", phase: "signal" },
      { organ: "liver", phase: "response" },
      { organ: null, fallbackIcon: "drop", phase: "response" },
    ],
    choices: [1, 3, 0, 2],
    order: [0, 1, 2, 3],
    sourceUrl: "https://www.ncbi.nlm.nih.gov/books/NBK279127/",
    en: {
      title: "How the pancreas and liver steady blood sugar",
      intro: "Between meals, see how a message from the pancreas tells the liver to release glucose.",
      routeLabel: "From falling blood sugar to glucose release",
      stops: [
        {
          name: "Blood sugar starts to fall",
          detail: "As less glucose enters the blood from your last meal, your cells keep using it. The amount of glucose in your blood can start to go down.",
        },
        {
          name: "Pancreas releases glucagon",
          detail: "As blood sugar falls, alpha cells in the pancreas release more of a hormone called glucagon. The blood carries this message to the liver.",
        },
        {
          name: "Liver breaks down stored glycogen",
          detail: "In response to glucagon, the liver breaks down some of its glycogen. Glycogen is the form in which the liver stores glucose for later.",
        },
        {
          name: "Glucose goes back into the blood",
          detail: "The liver releases glucose into the blood, helping keep blood sugar steady between meals. Cells around the body can use that glucose for energy.",
        },
      ],
      legend: [
        { phase: "signal", label: "Trigger and hormone signal" },
        { phase: "response", label: "Liver response" },
      ],
      quiz: "Put the steps in order",
      prompt: "Start when blood sugar begins to fall. How do the pancreas and liver help restore the supply of glucose?",
      tryAgain: "Check the order and try again.",
      source: "Source · Glucagon Physiology, Endotext",
    },
    zh: {
      title: "胰腺和肝脏怎样稳住血糖",
      intro: "两餐之间，看看胰腺怎样发出信号，让肝脏补充血液里的葡萄糖。",
      routeLabel: "从血糖下降到补充葡萄糖",
      stops: [
        {
          name: "血糖开始下降",
          detail: "上一顿饭带来的葡萄糖渐渐补充得少了，身体细胞还在用它。血液里的葡萄糖，也就是血糖，就可能开始下降。",
        },
        {
          name: "胰腺发出信号",
          detail: "血糖下降时，胰腺里的阿尔法细胞会增加分泌一种叫胰高血糖素的激素。血液把这个信号带到肝脏。",
        },
        {
          name: "肝脏分解糖原",
          detail: "肝脏收到信号后，会分解一部分储存的糖原。糖原是肝脏把葡萄糖存起来备用的形式。",
        },
        {
          name: "葡萄糖回到血液",
          detail: "肝脏把葡萄糖释放到血液中，帮助维持两餐之间的血糖。全身细胞可以利用这些葡萄糖获得能量。",
        },
      ],
      legend: [
        { phase: "signal", label: "血糖变化与激素信号" },
        { phase: "response", label: "肝脏响应" },
      ],
      quiz: "给血糖调节的步骤排序",
      prompt: "从血糖开始下降出发，胰腺和肝脏怎样补充葡萄糖？依次点击四个步骤。",
      tryAgain: "看看正确顺序，再试一次。",
      source: "资料来源 · Endotext《胰高血糖素生理学》",
    },
  },
  cooling: {
    loop: false,
    stops: [
      { organ: null, fallbackIcon: "body", phase: "signal" },
      { organ: "brain", phase: "signal" },
      { organ: "skin", phase: "response" },
      { organ: null, fallbackIcon: "drop", phase: "response" },
    ],
    choices: [3, 1, 0, 2],
    order: [0, 1, 2, 3],
    sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/9694408/",
    en: {
      title: "How the brain and skin cool you down when you run",
      intro: "Why can your face turn red and sweaty during a run? Follow the heat from your muscles to your skin.",
      routeLabel: "How the body sheds heat during a run",
      stops: [
        {
          name: "Muscles produce heat",
          detail: "Your leg muscles release heat as they use energy to run. Blood carries heat away from the working muscles, and your body temperature can rise.",
        },
        {
          name: "Brain responds to warmth",
          detail: "Temperature sensors send information to the hypothalamus, a part of the brain that helps control body temperature. The brain sends nerve signals that help your body shed heat.",
        },
        {
          name: "Skin gets more blood and makes sweat",
          detail: "Blood vessels in the skin widen so more warm blood reaches the surface, which can make your face look red. Sweat glands also release sweat onto the skin.",
        },
        {
          name: "Evaporating sweat carries away heat",
          detail: "As sweat changes from liquid to water vapor, it draws heat from the skin. Blood can then bring more heat from inside your body to the cooler skin.",
        },
      ],
      legend: [
        { phase: "signal", label: "Warming and temperature signals" },
        { phase: "response", label: "Cooling response" },
      ],
      quiz: "Put the steps in order",
      prompt: "Start with your muscles working during a run. What happens next, up to the point when sweat evaporates?",
      tryAgain: "Check the order and try again.",
      source: "Source · Temperature regulation during exercise, PubMed",
    },
    zh: {
      title: "跑步时，大脑和皮肤怎样帮你降温",
      intro: "跑步时为什么会脸红、出汗？跟着热量从腿部肌肉到达皮肤。",
      routeLabel: "跑步时身体的散热过程",
      stops: [
        {
          name: "肌肉运动产生热量",
          detail: "跑步时，腿部肌肉消耗能量，也产生热量。流动的血液把热量带到身体其他地方，体温可能随之升高。",
        },
        {
          name: "大脑收到升温信号",
          detail: "感知温度变化的信号传到大脑的下丘脑。这里参与调节体温，会通过神经发出散热指令。",
        },
        {
          name: "皮肤血流增加，汗腺出汗",
          detail: "皮肤里的血管扩张，让更多带着热量的血液流到体表，脸可能因此变红。同时，汗腺把汗液排到皮肤表面。",
        },
        {
          name: "汗液蒸发带走热量",
          detail: "汗液变成水蒸气时，会从皮肤吸收热量。皮肤凉下来后，血液还能继续把体内的热量带到皮肤散出去。",
        },
      ],
      legend: [
        { phase: "signal", label: "升温与温度信号" },
        { phase: "response", label: "散热反应" },
      ],
      quiz: "给跑步散热的步骤排序",
      prompt: "从肌肉运动产生热量开始，到汗液蒸发，依次点击四个步骤。",
      tryAgain: "看看正确顺序，再试一次。",
      source: "资料来源 · PubMed《运动中的体温调节》",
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
    correctOrder: isZh ? (spec.loop ? "正确路线：" : "正确顺序：") : (spec.loop ? "Correct route: " : "Correct order: "),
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

export function pathwayFeedbackNarration(id: PathwayId, locale: string, correct: boolean, reviewing = false): Narration {
  const pathway = getPathway(id, locale);
  const isZh = pathway.contentLang === "zh";
  const title = correct ? (isZh ? "回答正确！" : "Correct!") : (isZh ? "再想想。" : "Not quite.");
  const route = pathway.order.map((index) => pathway.stops[index].name).join(isZh ? "，再到" : ", then ");
  const detail = reviewing ? `${pathway.correctOrder}${route}` : `${pathway.tryAgain} ${route}`;
  return {
    id: `pathway:${id}:feedback:${correct ? "correct" : "wrong"}`,
    kind: "feedback",
    title,
    text: correct ? title : `${title} ${detail}`,
    lang: pathway.speechLang,
  };
}
