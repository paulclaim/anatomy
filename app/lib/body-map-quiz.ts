import type { OrganId } from "./anatomy-data";

export const bodyMapPoints = {
  brain: { side: "front", x: 115, y: 37, number: 1 },
  eyeball: { side: "front", x: 150, y: 65, number: 2 },
  ear: { side: "front", x: 94, y: 70, number: 3 },
  thyroid: { side: "front", x: 130, y: 108, number: 4 },
  lungs: { side: "front", x: 107, y: 155, number: 5 },
  heart: { side: "front", x: 151, y: 183, number: 6 },
  muscles: { side: "front", x: 67, y: 195, number: 7 },
  stomach: { side: "front", x: 162, y: 208, number: 8 },
  liver: { side: "front", x: 102, y: 221, number: 9 },
  gallbladder: { side: "front", x: 108, y: 250, number: 10 },
  pancreas: { side: "front", x: 145, y: 239, number: 11 },
  intestine: { side: "front", x: 128, y: 276, number: 12 },
  bladder: { side: "front", x: 130, y: 318, number: 13 },
  skeleton: { side: "front", x: 104, y: 388, number: 14 },
  "spinal-cord": { side: "back", x: 130, y: 168, number: 15 },
  spleen: { side: "back", x: 103, y: 202, number: 16 },
  kidneys: { side: "back", x: 153, y: 219, number: 17 },
  skin: { side: "back", x: 53, y: 237, number: 18 },
} as const satisfies Record<OrganId, { side: "front" | "back"; x: number; y: number; number: number }>;

const allQuestions: readonly OrganId[] = [
  "heart", "kidneys", "brain", "stomach", "thyroid", "ear", "spinal-cord",
  "muscles", "spleen", "intestine", "lungs", "gallbladder", "skeleton",
  "bladder", "skin", "eyeball", "pancreas", "liver",
];

export type BodyMapQuiz = {
  questions: readonly OrganId[];
  index: number;
  picked: OrganId | null;
  missed: readonly OrganId[];
};

export function startBodyMapQuiz(questions = allQuestions): BodyMapQuiz {
  return { questions, index: 0, picked: null, missed: [] };
}

export function pickBodyMapMarker(quiz: BodyMapQuiz, organId: OrganId): BodyMapQuiz {
  const target = quiz.questions[quiz.index];
  if (!target || quiz.picked === target) return quiz;
  const missed = quiz.picked === null && organId !== target ? [...quiz.missed, target] : quiz.missed;
  return { ...quiz, picked: organId, missed };
}

export function advanceBodyMapQuiz(quiz: BodyMapQuiz): BodyMapQuiz {
  const target = quiz.questions[quiz.index];
  if (!target || quiz.picked !== target) return quiz;
  return { ...quiz, index: quiz.index + 1, picked: null };
}
