import type { LearningCopy } from "../i18n/learning";
import type { Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import type { Narration } from "./narration";
import type { OrganId } from "./anatomy-data";
import type { LessonProgress } from "./study-state";

export function groupBySystem(organs: Organ[]) {
  const groups = new Map<string, Organ[]>();
  for (const organ of organs) {
    const members = groups.get(organ.system) ?? [];
    members.push(organ);
    groups.set(organ.system, members);
  }
  const digestive = organs.find((organ) => organ.id === "intestine")?.system;
  const pancreas = organs.find((organ) => organ.id === "pancreas");
  if (digestive && pancreas && pancreas.system !== digestive) groups.get(digestive)?.push(pancreas);
  return groups;
}

export function matchesLibrary(organ: Organ, query: string, locale: string) {
  const fields = [
    organ.name, organ.scientificName, organ.system, organ.description, organ.function, organ.location, organ.tissue,
    ...organ.conditions, ...organ.hotspots.flatMap((part) => [part.label, part.ta, part.detail]),
  ];
  const index = fields.join(" ").normalize("NFKC").toLocaleLowerCase(locale);
  return query.normalize("NFKC").trim().toLocaleLowerCase(locale).split(/\s+/).every((term) => index.includes(term));
}

type Step = {
  title: string;
  text?: string;
  parts?: Organ["hotspots"];
  image: "organ" | "location" | "section";
};

const simpleLocations = {
  zh: {
    heart: "心脏藏在胸口的中间，稍稍偏左。把手轻轻放在胸前，试着感受心跳。",
    brain: "大脑在头里，外面有硬硬的头骨保护。看看图中它在头的哪个位置。",
    lungs: "胸口里有左右两个肺，心脏在它们之间。慢慢吸一口气，感受胸口的变化。",
    liver: "肝脏在肚子的右上方，藏在右边的肋骨下面。在图上把它找出来。",
    kidneys: "两个肾脏靠近后背，在脊柱左右两边。看看图里这对像豆子一样的器官。",
    eyeball: "眼球住在头骨前面的小窝里。图上可以找到眼球和它后面的视神经。",
    intestine: "肠在肚子里弯弯绕绕。看看图里这么长的肠是怎样装进肚子里的。",
    pancreas: "胰腺在肚子的上半部，藏在胃的后面。看看图中它离肠有多近。",
    skin: "皮肤盖住了你的全身。看看手背，再看看图中皮肤下面藏着哪些层。",
    stomach: "胃在肚子的左上方，藏在左边肋骨下面。看看它上方连着食管，下方通往小肠。",
    ear: "耳朵长在脑袋左右两侧，外耳只是一部分，里面还有鼓膜和像小蜗牛一样的耳蜗。",
    bladder: "膀胱在下腹部中间、骨盆的保护里面，像一个有弹性的小气球，用来存尿液。",
    spleen: "脾脏躲在肚子左上方，靠近背面的肋骨下面，就在胃的旁边，负责帮血液做清洁和免疫巡逻。",
    "spinal-cord": "脊髓藏在脊柱骨头保护的椎管里面，从大脑一路向下延伸到腰背，是身体传递神经信号的超级主干道。",
    thyroid: "甲状腺贴在脖子正前方、喉结下面的气管两侧，像一只张开翅膀保护气道的小蝴蝶。",
    gallbladder: "胆囊像一颗小小的高尔夫球或梨子，安静地窝在右侧肝脏下面的胆囊窝里，帮身体存放胆汁。",
    skeleton: "骨骼遍布头颅、胸廓、脊柱、骨盆和四肢的深处，206 块骨头连在一起，搭出人体的坚固支架。",
    muscles: "肌肉覆盖在全身骨骼外面并附着在骨头上，从胸部、手臂、腹部到大腿，一收一放带动身体各种动作。",
  },
  en: {
    heart: "Your heart is in the middle of your chest, a little to the left. Put a hand on your chest and see if you can feel it beat.",
    brain: "The brain is inside your head, protected by the hard bones of your skull. Find it in the picture.",
    lungs: "You have a lung on each side of your chest, with the heart in between. Take a slow breath and notice your chest move.",
    liver: "The liver sits high on the right side of your belly, tucked under your ribs. Find it in the picture.",
    kidneys: "Your kidneys sit near your back, one on each side of your backbone. Can you spot the two bean shapes?",
    eyeball: "Your eye sits in a little space in the front of your skull. Spot the eye and the nerve behind it.",
    intestine: "The intestines wind around inside your belly. Look at how much intestine fits into that small space.",
    pancreas: "The pancreas is high in your belly, behind your stomach. Look for where it comes close to the intestine.",
    skin: "Skin covers your whole body. Look at your hand, then look at the layers hidden below the surface in the picture.",
    stomach: "The stomach sits high on the left side of your belly, tucked just under the ribs between the esophagus and small intestine.",
    ear: "Your ears sit on each side of your head. Look inside to find the eardrum, tiny ear bones, and the snail-shaped cochlea.",
    bladder: "The bladder rests low in your pelvis at the front of your lower belly, tucked behind the pelvic bones.",
    spleen: "The spleen hides high on the left side of your belly under the ribs, near your back and right beside the stomach.",
    "spinal-cord": "The spinal cord runs down inside the bony tunnel of your spine, from the base of your brain to your lower back.",
    thyroid: "The thyroid sits right at the front of your lower neck, hugging the windpipe just below your voice box.",
    gallbladder: "The gallbladder is a small pear-shaped pouch tucked neatly underneath the right side of your liver.",
    skeleton: "Your skeleton forms the sturdy inner frame under your skin—from your skull and ribcage down to your legs and feet.",
    muscles: "Your muscles wrap over your bones all around your body, in your chest, arms, belly, and legs, pulling to make you move.",
  },
} satisfies Record<string, Record<OrganId, string>>;

export function lessonSteps(organ: Organ, t: UiDictionary, copy: LearningCopy, locale: string): Step[] {
  const locations = simpleLocations[locale as keyof typeof simpleLocations];
  return [
    { title: copy.overview, text: organ.childDescription ?? organ.description, image: "organ" },
    { title: t.info.location, text: locations?.[organ.id] ?? organ.location, image: "location" },
    { title: t.viewer.structures,
      parts: organ.id === "heart" ? organ.hotspots : organ.hotspots.slice(0, 2), image: organ.id === "heart" ? "section" : "organ" },
  ];
}

export function stepNarration(organ: Organ, step: Step, index: number): Narration {
  const text = step.text ?? step.parts?.map((part) => `${part.label}：${part.childDetail ?? part.detail}`).join(" ");
  return { id: `lesson:${organ.id}:${index}`, kind: "lesson", title: step.title, text: `${step.title}。 ${text ?? ""}` };
}

const simpleFunctions = {
  zh: {
    heart: "把血液送到全身", brain: "帮助我们思考、记忆和行动", lungs: "让血液获得氧气，排出二氧化碳",
    liver: "处理营养，制造帮助消化的胆汁", kidneys: "过滤血液，产生尿液", eyeball: "接收光线，让我们看见东西",
    intestine: "消化食物，吸收营养", pancreas: "产生消化酶，并帮助调节血糖", skin: "保护身体，感受触摸",
    stomach: "储存并搅拌食物，初步消化蛋白质", ear: "接收声音并帮助保持身体平衡",
    bladder: "暂时储存尿液并控制排出", spleen: "过滤衰老红细胞并支持身体免疫",
    "spinal-cord": "在大脑与全身之间高速传递神经信号并负责快速反射",
    thyroid: "分泌甲状腺激素，调节新陈代谢、体温与生长发育",
    gallbladder: "储存并浓缩肝脏分泌的胆汁，帮助消化油脂",
    skeleton: "支撑身体形态、保护内部脏器并参与造血",
    muscles: "通过收缩牵拉骨骼产生动作，并维持姿势与体温",
  },
  en: {
    heart: "Pump blood around the body", brain: "Help us think, remember, and move", lungs: "Bring oxygen into the blood and remove carbon dioxide",
    liver: "Process nutrients and make bile", kidneys: "Filter blood and make urine", eyeball: "Take in light so we can see",
    intestine: "Digest food and absorb nutrients", pancreas: "Make digestive juices and help control blood sugar", skin: "Protect the body and sense touch",
    stomach: "Hold and churn food while breaking down proteins", ear: "Capture sound waves and help keep your balance",
    bladder: "Store urine safely until it leaves the body", spleen: "Filter old red blood cells and support immune defense",
    "spinal-cord": "Relay nerve signals between brain and body and drive quick reflexes",
    thyroid: "Make hormones that pace energy use, warmth, and growth",
    gallbladder: "Store and concentrate bile to help break down fats",
    skeleton: "Support the body, protect organs, and make new blood cells",
    muscles: "Contract to move bones, hold posture, and generate heat",
  },
} satisfies Record<string, Record<OrganId, string>>;

type LessonQuestion = {
  prompt: string;
  options: string[];
  optionIds: OrganId[];
  correct: string;
  explanation: string;
};

export function lessonQuestions(organ: Organ, organs: Organ[], locale: string, copy: LearningCopy): LessonQuestion[] {
  const index = organs.findIndex((item) => item.id === organ.id);
  const others = [...organs.slice(index + 1), ...organs.slice(0, index)];
  const simple = simpleFunctions[locale as keyof typeof simpleFunctions];
  const work = (item: Organ) => simple?.[item.id] ?? item.function;
  const part = organ.hotspots[0];
  const makeQuestion = (prompt: string, label: (item: Organ) => string, position: number, explanation: string) => {
    const choices = others.slice(0, 2);
    choices.splice(position % (choices.length + 1), 0, organ);
    return {
      prompt: format(prompt, { organ: organ.name }),
      correct: label(organ),
      options: choices.map(label),
      optionIds: choices.map((item) => item.id),
      explanation,
    };
  };
  return [
    makeQuestion(copy.functionQuestion, work, index + 1, work(organ)),
    makeQuestion(copy.structureQuestion, (item) => item.hotspots[0].label, index + 2,
      `${part.label}：${part.childDetail ?? part.detail}`),
  ];
}

export function questionNarration(organ: Organ, item: LessonQuestion, index: number): Narration {
  return {
    id: `lesson:${organ.id}:quiz:${index}`,
    kind: "quiz",
    title: item.prompt,
    text: `${item.prompt} ${item.options.map((option, position) => `${position + 1}: ${option}`).join(". ")}`,
  };
}

export function lessonNarration(organ: Organ, organs: Organ[], t: UiDictionary, copy: LearningCopy, locale: string, progress: LessonProgress): Narration {
  const step = lessonSteps(organ, t, copy, locale)[progress.step];
  if (step) return stepNarration(organ, step, progress.step);
  const questions = lessonQuestions(organ, organs, locale, copy);
  const question = questions[progress.question];
  if (!question) {
    const result = format(t.quiz.score, { score: String(progress.score), total: String(questions.length) });
    return { id: `lesson:${organ.id}:result`, kind: "summary", title: t.quiz.done, text: `${t.quiz.done}. ${result}` };
  }
  if (progress.picked === null) return questionNarration(organ, question, progress.question);
  const title = progress.picked === organ.id ? t.quiz.correct : t.quiz.wrong;
  return { id: `lesson:${organ.id}:answer:${progress.question}`, kind: "feedback", title, text: `${title}. ${question.explanation}` };
}
