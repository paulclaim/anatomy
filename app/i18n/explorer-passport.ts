import type { OrganId } from "../lib/anatomy-data";
import type { CuriosityMission, LabId, SquadId } from "../lib/explorer-badges";
import type { Narration } from "../lib/narration";
import { format } from "./types";

type SquadCopy = {
  name: string;
  slogan: string;
};

type RankCopy = {
  title: string;
  subtitle: string;
};

export type LabCardCopy = {
  id: LabId;
  organId: OrganId;
  title: string;
  tagline: string;
  badge: string;
  cta: string;
};

export type ExplorerPassportCopy = {
  lang: "zh" | "en";
  speechLang: "zh-CN" | "en-US";
  labsSectionTitle: string;
  labsSectionIntro: string;
  labDoneBadge: string;
  labTryBadge: string;
  missionTitle: string;
  missionReadLabel: string;
  missionLabCta: string;
  missionLessonCta: string;
  missionReviewCta: string;
  missionLabTemplate: string;
  missionLessonTemplate: string;
  missionAllDoneText: string;
  missionOrganNames: Record<OrganId, string>;
  labs: readonly LabCardCopy[];
  passportTitle: string;
  passportSubtitle: string;
  rankLabel: string;
  starsLabel: string;
  stickersLabel: string;
  pathwaysLabel: string;
  nextRankTemplate: string;
  maxRankReached: string;
  ranks: readonly [RankCopy, RankCopy, RankCopy, RankCopy];
  squadsTitle: string;
  squadUnlocked: string;
  squadProgressTemplate: string;
  squads: Record<SquadId, SquadCopy>;
  stickerWallTitle: string;
  stickerWallHint: string;
  stickerLitLabel: string;
  stickerLockedLabel: string;
  stickerAriaTemplate: string;
  celebrationBadge: string;
  celebrationTitle: string;
  celebrationBody: string;
};

const zh: ExplorerPassportCopy = {
  lang: "zh",
  speechLang: "zh-CN",
  labsSectionTitle: "互动小实验游乐场",
  labsSectionIntro: "动动手指做实验，看看身体里奇妙的机关怎么工作！",
  labDoneBadge: "贴纸已点亮",
  labTryBadge: "等你来挑战",
  missionTitle: "今日好奇心小任务",
  missionReadLabel: "朗读任务",
  missionLabCta: "一键出发做实验",
  missionLessonCta: "去点亮贴纸",
  missionReviewCta: "重温最喜欢的器官",
  missionLabTemplate: "去玩「{lab}」，帮【{organ}】点亮它的彩色贴纸吧！",
  missionLessonTemplate: "下一站去认识【{organ}】，完成小测验就能点亮新贴纸！",
  missionAllDoneText: "太厉害了！全部 18 枚器官贴纸都点亮啦，再来重温最喜欢的【{organ}】吧！",
  missionOrganNames: {
    heart: "心脏",
    brain: "大脑",
    lungs: "肺",
    liver: "肝脏",
    kidneys: "肾脏",
    eyeball: "眼球",
    intestine: "肠",
    pancreas: "胰腺",
    skin: "皮肤",
    stomach: "胃",
    ear: "耳朵",
    bladder: "膀胱",
    spleen: "脾脏",
    "spinal-cord": "脊髓",
    thyroid: "甲状腺",
    gallbladder: "胆囊",
    skeleton: "骨骼",
    muscles: "肌肉",
  },
  labs: [
    {
      id: "heartbeat",
      organId: "heart",
      title: "咚咚心跳小实验",
      tagline: "猜一猜奔跑时心跳有多快，看氧气小红点加速冲刺！",
      badge: "心脏 · 动力泵",
      cta: "开始心跳实验",
    },
    {
      id: "pupil",
      organId: "eyeball",
      title: "瞳孔手电筒实验",
      tagline: "打开手电筒照一照，看看黑眼珠里的小窗口怎么变大小！",
      badge: "眼球 · 小相机",
      cta: "照一照瞳孔",
    },
    {
      id: "hearing",
      organId: "ear",
      title: "耳朵声音波浪实验",
      tagline: "拖动高音低音滑杆，听听耳蜗里哪一段会跟着亮起来！",
      badge: "耳朵 · 小蜗牛",
      cta: "听听声波秘密",
    },
    {
      id: "elbow",
      organId: "muscles",
      title: "弯手肘拿杯子",
      tagline: "拖动手臂弯一弯，看看肌肉和骨头怎样配合举起水杯！",
      badge: "骨骼与肌肉",
      cta: "试试举起杯子",
    },
    {
      id: "lung-atlas",
      organId: "lungs",
      title: "肺泡放大镜",
      tagline: "一层层放大呼吸树，找到把氧气交给血液的神奇小泡泡！",
      badge: "肺 · 呼吸树",
      cta: "放大看肺泡",
    },
  ],
  passportTitle: "小小身体探险家收集册",
  passportSubtitle: "完成器官课程和协同路线就能点亮彩色贴纸，集齐整支超级小队解锁勋章！",
  rankLabel: "当前探险称号",
  starsLabel: "星章总数",
  stickersLabel: "点亮贴纸",
  pathwaysLabel: "协同路线",
  nextRankTemplate: "再收集 {stars} 颗星章就能晋级啦！",
  maxRankReached: "已经登上最高探险巅峰，向你致敬！",
  ranks: [
    { title: "好奇小萌新", subtitle: "刚刚背上小书包，准备出发认识身体！" },
    { title: "身体小侦探", subtitle: "已经发现不少身体秘密，真是个细心观察家！" },
    { title: "超级器官队长", subtitle: "带领多个器官小队协同作战，超级可靠！" },
    { title: "人体探险大师", subtitle: "对身体的奥秘了如指掌，是最棒的探险家！" },
  ],
  squadsTitle: "5 大超级小队勋章",
  squadUnlocked: "小队集结成功",
  squadProgressTemplate: "{done} / {total} 已点亮",
  squads: {
    "power-pump": {
      name: "动力双宝小队",
      slogan: "心脏咚咚跳，肺部深呼吸，把氧气能量送往全身！",
    },
    "super-command": {
      name: "超级指挥官小队",
      slogan: "看清世界、听见歌声、感受温度与思考的总司令部！",
    },
    "food-factory": {
      name: "美食加工厂小队",
      slogan: "把美味食物变成身体爱吃的营养和力气！",
    },
    "mighty-movers": {
      name: "大力士行动队",
      slogan: "坚固骨头搭支架，强壮肌肉拉着我们跑和跳！",
    },
    "clean-guardians": {
      name: "身体小卫士小队",
      slogan: "过滤垃圾、调节节奏，每天默默保护身体干干净净！",
    },
  },
  stickerWallTitle: "18 枚器官水彩贴纸墙",
  stickerWallHint: "点亮的贴纸会焕发光彩；点击任意贴纸卡片可以直接前往探索或学习。",
  stickerLitLabel: "已点亮",
  stickerLockedLabel: "未解锁",
  stickerAriaTemplate: "{organ} · {status}，点击前往探索",
  celebrationBadge: "贴纸收集册更新",
  celebrationTitle: "太棒了！{organ}贴纸已点亮！",
  celebrationBody: "它已经放进你的「小小身体探险家收集册」啦，快去看看有没有解锁超级小队勋章吧！",
};

const en: ExplorerPassportCopy = {
  lang: "en",
  speechLang: "en-US",
  labsSectionTitle: "Interactive Experiment Playground",
  labsSectionIntro: "Play with hands-on labs to see how the amazing parts of your body work!",
  labDoneBadge: "Sticker lit",
  labTryBadge: "Ready to try",
  missionTitle: "Today's Curiosity Mission",
  missionReadLabel: "Read mission",
  missionLabCta: "Launch experiment",
  missionLessonCta: "Collect sticker",
  missionReviewCta: "Revisit favorite organ",
  missionLabTemplate: "Try \"{lab}\" and light up your {organ} sticker!",
  missionLessonTemplate: "Next stop: meet the {organ} and finish its short quiz to unlock its sticker!",
  missionAllDoneText: "Amazing! All 18 organ stickers are shining—revisit your favorite {organ} anytime!",
  missionOrganNames: {
    heart: "Heart",
    brain: "Brain",
    lungs: "Lungs",
    liver: "Liver",
    kidneys: "Kidneys",
    eyeball: "Eye",
    intestine: "Intestine",
    pancreas: "Pancreas",
    skin: "Skin",
    stomach: "Stomach",
    ear: "Ear",
    bladder: "Bladder",
    spleen: "Spleen",
    "spinal-cord": "Spinal cord",
    thyroid: "Thyroid",
    gallbladder: "Gallbladder",
    skeleton: "Skeleton",
    muscles: "Muscles",
  },
  labs: [
    {
      id: "heartbeat",
      organId: "heart",
      title: "Heartbeat & Exercise Lab",
      tagline: "Predict how fast your heart beats when running and watch oxygen dots race!",
      badge: "Heart · Power pump",
      cta: "Open heartbeat lab",
    },
    {
      id: "pupil",
      organId: "eyeball",
      title: "Pupil Flashlight Lab",
      tagline: "Shine a bright light and watch the eye's dark window shrink or grow!",
      badge: "Eye · Light window",
      cta: "Try flashlight lab",
    },
    {
      id: "hearing",
      organId: "ear",
      title: "Ear Sound Wave Lab",
      tagline: "Slide pitch from drum-low to whistle-high to see where the spiral cochlea glows!",
      badge: "Ear · Sound spiral",
      cta: "Explore sound waves",
    },
    {
      id: "elbow",
      organId: "muscles",
      title: "Bend Elbow & Lift Cup",
      tagline: "Drag the forearm to watch bones, biceps, and tendons team up to lift a cup!",
      badge: "Skeleton & Muscles",
      cta: "Try lifting the cup",
    },
    {
      id: "lung-atlas",
      organId: "lungs",
      title: "Lung & Alveoli Magnifier",
      tagline: "Zoom deep into the breathing tree to find tiny air sacs sharing oxygen!",
      badge: "Lungs · Air tree",
      cta: "Zoom into alveoli",
    },
  ],
  passportTitle: "Little Body Explorer Passport",
  passportSubtitle: "Finish organ lessons and pathways to light up watercolor stickers and unlock squad badges!",
  rankLabel: "Explorer rank",
  starsLabel: "Total stars",
  stickersLabel: "Stickers lit",
  pathwaysLabel: "Pathways",
  nextRankTemplate: "Collect {stars} more star(s) to reach the next rank!",
  maxRankReached: "Top explorer rank unlocked—hats off to you!",
  ranks: [
    { title: "Curious Rookie", subtitle: "Backpack packed and ready to explore the human body!" },
    { title: "Body Detective", subtitle: "You are already spotting clever body clues everywhere!" },
    { title: "Super Organ Captain", subtitle: "Leading organ squads in teamwork like a true pro!" },
    { title: "Human Body Master", subtitle: "You know how the whole body teams up—what an explorer!" },
  ],
  squadsTitle: "5 Super Squad Badges",
  squadUnlocked: "Squad unlocked",
  squadProgressTemplate: "{done} / {total} lit",
  squads: {
    "power-pump": {
      name: "Power Pump Squad",
      slogan: "Heart thumping and lungs breathing to rush oxygen everywhere!",
    },
    "super-command": {
      name: "Super Command Squad",
      slogan: "Seeing, hearing, feeling, and steering every bright idea!",
    },
    "food-factory": {
      name: "Food Factory Squad",
      slogan: "Turning yummy meals into fuel and nutrients for your day!",
    },
    "mighty-movers": {
      name: "Mighty Movers Squad",
      slogan: "Sturdy bones and strong muscles built to run, jump, and play!",
    },
    "clean-guardians": {
      name: "Clean Guardians Squad",
      slogan: "Filtering, balancing, and keeping your body fresh and safe!",
    },
  },
  stickerWallTitle: "18 Organ Watercolor Stickers",
  stickerWallHint: "Lit stickers shine in full color. Tap any sticker card to jump straight to exploring!",
  stickerLitLabel: "Unlocked",
  stickerLockedLabel: "Locked",
  stickerAriaTemplate: "{organ} · {status}, tap to explore",
  celebrationBadge: "Passport Updated",
  celebrationTitle: "Awesome! {organ} sticker unlocked!",
  celebrationBody: "Added to your Little Body Explorer Passport—open your profile to check your squad badges!",
};

export function getExplorerPassportCopy(locale: string): ExplorerPassportCopy {
  return locale === "zh" ? zh : en;
}

export function buildMissionText(
  locale: string,
  mission: CuriosityMission,
  organName?: string,
): string {
  const copy = getExplorerPassportCopy(locale);
  const resolvedOrganName = organName ?? copy.missionOrganNames[mission.organId];
  if (mission.allCompleted) {
    return format(copy.missionAllDoneText, { organ: resolvedOrganName });
  }
  if (mission.labId) {
    const lab = copy.labs.find((item) => item.id === mission.labId);
    if (lab) {
      return format(copy.missionLabTemplate, { lab: lab.title, organ: resolvedOrganName });
    }
  }
  return format(copy.missionLessonTemplate, { organ: resolvedOrganName });
}

export function missionNarration(locale: string, missionText: string): Narration {
  const copy = getExplorerPassportCopy(locale);
  return {
    id: "explorer:mission",
    kind: "summary",
    lang: copy.speechLang,
    title: copy.missionTitle,
    text: missionText,
  };
}
