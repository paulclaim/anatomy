import type { Hotspot, Organ } from "../i18n/merge";

export type Narration = {
  id: string;
  kind: "organ" | "structure" | "lesson" | "quiz" | "feedback" | "summary";
  title: string;
  text: string;
  lang?: string;
};

export function describeOrgan(organ: Organ, childrenMode: boolean): Narration {
  return {
    id: `organ:${organ.id}`,
    kind: "organ",
    title: organ.name,
    text: `${organ.name}. ${childrenMode && organ.childDescription ? organ.childDescription : `${organ.description} ${organ.funFact}`}`,
  };
}

export function describeStructure(organ: Organ, hotspot: Hotspot, childrenMode: boolean): Narration {
  return {
    id: `structure:${organ.id}:${hotspot.id}`,
    kind: "structure",
    title: hotspot.label,
    text: `${hotspot.label}. ${childrenMode && hotspot.childDetail ? hotspot.childDetail : hotspot.detail}`,
  };
}
