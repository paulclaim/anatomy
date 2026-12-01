const english = {
  title: "How the heart and lungs work together",
  intro: "Follow one drop of blood from your body, through your lungs, and back again.",
  loop: "Route of the blood",
  stops: [
    { name: "Whole body", detail: "Your body uses oxygen from the blood. Blood with less oxygen travels back to the right side of the heart." },
    { name: "Right side of the heart", detail: "Blood enters the right atrium. It moves into the right ventricle, which pumps it to the lungs through the pulmonary artery." },
    { name: "Lungs", detail: "The blood picks up oxygen from the air you breathe in and gives off carbon dioxide. It returns to the left side of the heart through the pulmonary veins." },
    { name: "Left side of the heart", detail: "Blood enters the left atrium, then moves into the left ventricle. The left ventricle pumps it through the aorta to the rest of your body." },
  ],
  low: "Less oxygen",
  high: "More oxygen",
  quiz: "Put the stops in order",
  prompt: "Start with blood arriving at the right side of the heart. Tap the four stops in order until it reaches the body again.",
  tryAgain: "Check the route and try again.",
  source: "Source · NIH National Heart, Lung, and Blood Institute",
};

const chinese: typeof english = {
  title: "心脏和肺怎样一起工作",
  intro: "跟着一滴血，从全身出发，穿过心脏和肺，再回到全身。",
  loop: "血液循环路线",
  stops: [
    { name: "全身", detail: "身体各处用掉血液带来的氧气。含氧较少的血液沿着静脉回到心脏右侧。" },
    { name: "心脏右侧", detail: "血液先进入右心房，再进入右心室。右心室把血液经肺动脉送到肺。" },
    { name: "肺", detail: "血液从吸入的空气中获得氧气，释放二氧化碳，然后经肺静脉回到心脏左侧。" },
    { name: "心脏左侧", detail: "血液先进入左心房，再进入左心室。左心室把血液经主动脉送往全身。" },
  ],
  low: "含氧较少",
  high: "含氧较多",
  quiz: "给血液经过的地方排序",
  prompt: "从心脏右侧开始，按顺序点击四站，直到血液回到全身。",
  tryAgain: "看看正确路线，再试一次。",
  source: "资料来源 · 美国国家心脏、肺和血液研究所",
};

export function getCirculationCopy(locale: string) {
  return locale === "zh" ? chinese : english;
}

export const circulationSource = "https://www.nhlbi.nih.gov/health/heart/blood-flow";

export const circulationOrder = [1, 2, 3, 0] as const;
