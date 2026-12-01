import type { LungAtlasLayer, LungAtlasStructure } from "../lib/lung-atlas";

type AtlasCopy = {
  lang: string;
  title: string;
  back: string;
  levels: string;
  hint: string;
  structures: string;
  source: string;
  artCredit: string;
  layers: Record<LungAtlasLayer, { title: string; alt: string }>;
  zoom: Record<Exclude<LungAtlasLayer, "lungs">, string>;
  notes: Record<LungAtlasStructure, readonly [name: string, description: string]>;
};

const zh: AtlasCopy = {
  lang: "zh",
  title: "肺的分层图谱",
  back: "返回人体地图",
  levels: "图谱层级",
  hint: "点图上的编号，查看对应的结构。",
  structures: "结构标注",
  source: "呼吸系统参考资料",
  artCredit: "插图由 NIAID 提供 · NIH BioArt",
  layers: {
    lungs: { title: "肺", alt: "肺的正面示意图。图左是人体的右肺，图右是人体的左肺。" },
    bronchi: { title: "支气管", alt: "支气管树示意图。气管在中央分叉，气道在两侧肺内逐渐分成更细的分支。" },
    alveoli: { title: "肺泡", alt: "肺泡剖面。浅色气腔下方和右侧有一条含红细胞的毛细血管。" },
  },
  zoom: { bronchi: "放大看支气管", alveoli: "继续放大看肺泡" },
  notes: {
    trachea: ["气管", "空气从喉部沿气管向下，再分别进入通往左右两肺的气道。"],
    "right-lung": ["右肺", "右肺分为上叶、中叶和下叶。从人的正面看，右肺在图左。"],
    "left-lung": ["左肺", "左肺分为上叶和下叶。靠近心脏的一侧有个凹进去的地方，给心脏留出空间。"],
    "main-bronchi": ["主支气管", "气管分成左右两条主支气管，各通向一侧肺。放大后可以看到这些气道如何继续分支。"],
    carina: ["气管分叉", "这是气管分成左、右主支气管的地方，分叉处内侧的隆起叫气管隆嵴。"],
    "lobar-bronchus": ["叶支气管", "主支气管分出的较粗气道，每条叶支气管把空气送往一个肺叶。"],
    bronchiole: ["细支气管", "更细的气道把空气送向许多细小的肺泡。继续放大，可以看看空气到达那里后发生什么。"],
    "alveolar-space": ["肺泡气腔", "这是肺泡里装空气的小空间。氧气从这里进入血液，二氧化碳则从血液进入气腔，随后被呼出。"],
    "alveolar-wall": ["肺泡壁", "肺泡壁紧挨着毛细血管壁。它们很薄，氧气和二氧化碳可以穿过。"],
    capillary: ["毛细血管", "肺泡周围这些很细的血管让血液流经肺泡壁旁边，在这里完成气体交换。"],
    "red-blood-cell": ["红细胞", "血液里的红细胞接收来自肺泡的氧气，再把氧气带往全身。"],
  },
};

const en: AtlasCopy = {
  lang: "en",
  title: "Lung atlas",
  back: "Back to the body map",
  levels: "Atlas levels",
  hint: "Select a number on the illustration to see the structure it marks.",
  structures: "Structure labels",
  source: "About the respiratory system",
  artCredit: "Illustration courtesy of NIAID · NIH BioArt",
  layers: {
    lungs: { title: "Lungs", alt: "Front view of the lungs. The person's right lung is on the left side of the picture." },
    bronchi: { title: "Bronchi", alt: "Diagram of the bronchial tree. The windpipe divides in the middle, and the airways branch into smaller tubes in both lungs." },
    alveoli: { title: "Alveoli", alt: "Cross-section of an alveolus. A capillary with red blood cells curves below and to the right of the air space." },
  },
  zoom: { bronchi: "Zoom in on the bronchi", alveoli: "Zoom in on the alveoli" },
  notes: {
    trachea: ["Trachea", "Air travels down this tube, also called the windpipe, before dividing between the two lungs."],
    "right-lung": ["Right lung", "The right lung has three lobes. When you face a person, their right lung is on your left."],
    "left-lung": ["Left lung", "The left lung has two lobes. A dip along its inner edge leaves room for the heart."],
    "main-bronchi": ["Main bronchi", "The windpipe divides into two main bronchi, one for each lung. Zoom in to follow their branches."],
    carina: ["Tracheal split", "The trachea splits here into the right and left main bronchi. The ridge inside the split is called the carina."],
    "lobar-bronchus": ["Lobar bronchus", "These large branches of the main bronchi each carry air toward one lobe of a lung."],
    bronchiole: ["Bronchiole", "These smaller airways carry air toward tiny air sacs called alveoli. Zoom in to see what happens there."],
    "alveolar-space": ["Alveolar air space", "Air fills this tiny space. Oxygen moves from here into the blood, and carbon dioxide moves the other way to be breathed out."],
    "alveolar-wall": ["Alveolar wall", "The wall sits against the capillary wall. Both walls are thin enough for oxygen and carbon dioxide to pass through."],
    capillary: ["Capillary", "These tiny blood vessels carry blood past the walls of the alveoli so the two gases can be exchanged."],
    "red-blood-cell": ["Red blood cell", "Red blood cells pick up oxygen from the alveoli and carry it around your body."],
  },
};

export function getLungAtlasCopy(locale: string) {
  return locale === "zh" ? zh : en;
}
