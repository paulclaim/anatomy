import type { ElbowStructure } from "../lib/elbow-motion";

type ElbowCopy = {
  lang: string;
  title: string;
  system: string;
  instruction: string;
  diagram: string;
  angle: string;
  straight: string;
  lift: string;
  markers: string;
  source: string;
  structure: Record<ElbowStructure, readonly [name: string, detail: string]>;
};

const zh: ElbowCopy = {
  lang: "zh",
  title: "弯手肘拿杯子",
  system: "运动系统",
  instruction: "拖动图中的前臂，或调节下方滑杆，看看杯子是怎么被抬起来的。",
  diagram: "手臂侧面示意图，前臂绕肘关节转动，带着手里的杯子一起抬起。",
  angle: "屈肘角度",
  straight: "伸直手臂",
  lift: "举起杯子",
  markers: "手臂结构",
  source: "OpenStax · 上肢肌肉与运动",
  structure: {
    joint: ["肘关节", "上臂和前臂在这里相接。弯手肘时，前臂绕肘关节转动。"],
    bones: ["手臂的骨头", "上臂有一根肱骨。前臂的两根骨头是靠拇指一侧的桡骨和靠小指一侧的尺骨。"],
    biceps: ["肱二头肌", "抬起杯子时，上臂前侧的肱二头肌和其他屈肌一起收缩。观察这块肌肉，弯手肘时它会变短，肌腹会鼓起来。"],
    triceps: ["肱三头肌", "这块肌肉位于上臂后侧。前臂弯起时，它会被拉长。主动把手肘伸直时，它会收缩。"],
    tendons: ["肌腱", "肌腱把肌肉连到骨头上。肱二头肌通过肌腱牵拉桡骨，肱三头肌通过肌腱牵拉尺骨。"],
  },
};

const en: ElbowCopy = {
  lang: "en",
  title: "Bend your elbow to lift a cup",
  system: "Musculoskeletal system",
  instruction: "Drag the forearm in the picture or move the slider to see how the arm lifts the cup.",
  diagram: "Side view of an arm. The forearm pivots at the elbow and lifts the cup held in the hand.",
  angle: "Elbow bend",
  straight: "Straighten the arm",
  lift: "Lift the cup",
  markers: "Arm structures",
  source: "OpenStax · Upper limb muscles and movement",
  structure: {
    joint: ["Elbow joint", "The upper arm meets the forearm here. When you bend your elbow, the forearm pivots at this joint."],
    bones: ["Arm bones", "The upper arm has one bone called the humerus. The two forearm bones are the radius on the thumb side and the ulna on the little-finger side."],
    biceps: ["Biceps", "When you lift the cup, the biceps at the front of the upper arm contracts along with other bending muscles. Watch it shorten and bulge as the elbow bends."],
    triceps: ["Triceps", "This muscle is at the back of the upper arm. It lengthens as the elbow bends and contracts when you actively straighten your elbow."],
    tendons: ["Tendons", "Tendons connect muscles to bones. The biceps tendon pulls on the radius, and the triceps tendon pulls on the ulna."],
  },
};

export function getElbowCopy(locale: string) {
  return locale === "zh" ? zh : en;
}
