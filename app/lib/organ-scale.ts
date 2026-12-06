import type { OrganId } from "./anatomy-data";

export type ScaleNoteKind = "standard" | "coiled-intestine" | "spread-skin" | "full-body";

export type OrganScaleSpec = {
  /** 解剖主尺度（厘米），与双语词条数值保持自洽。 */
  cm: number;
  noteKind: ScaleNoteKind;
};

export const ORGAN_SCALES: Record<OrganId, OrganScaleSpec> = {
  eyeball: { cm: 2.4, noteKind: "standard" },
  thyroid: { cm: 5, noteKind: "standard" },
  ear: { cm: 6, noteKind: "standard" },
  gallbladder: { cm: 8.5, noteKind: "standard" },
  bladder: { cm: 9, noteKind: "standard" },
  kidneys: { cm: 11.5, noteKind: "standard" },
  spleen: { cm: 12, noteKind: "standard" },
  heart: { cm: 12.5, noteKind: "standard" },
  pancreas: { cm: 15, noteKind: "standard" },
  brain: { cm: 16.5, noteKind: "standard" },
  liver: { cm: 22, noteKind: "standard" },
  stomach: { cm: 25, noteKind: "standard" },
  lungs: { cm: 26, noteKind: "standard" },
  intestine: { cm: 32, noteKind: "coiled-intestine" },
  "spinal-cord": { cm: 43.5, noteKind: "standard" },
  skin: { cm: 140, noteKind: "spread-skin" },
  skeleton: { cm: 170, noteKind: "full-body" },
  muscles: { cm: 170, noteKind: "full-body" },
};

export const FIST_REFERENCE_CM = 10;

const SCALE_BAR_CANDIDATES = [1, 2, 5, 10, 20, 25, 50] as const;
const MAGNIFIER_THRESHOLD_PX = 28;

export type ScaleSpecimenMetric = {
  id: OrganId;
  cm: number;
  noteKind: ScaleNoteKind;
  ratio: number;
  heightPx: number;
  displayHeightPx: number;
  needsMagnifier: boolean;
};

export type ScaleFistMetric = {
  cm: number;
  ratio: number;
  heightPx: number;
  displayHeightPx: number;
  needsMagnifier: boolean;
};

export type ScaleComparisonResult = {
  maxCm: number;
  primary: ScaleSpecimenMetric;
  reference: ScaleSpecimenMetric;
  fist: ScaleFistMetric;
  barCm: number;
  barPercent: number;
  similar: boolean;
  timesLabel: string;
  largerId: OrganId;
  smallerId: OrganId;
  specialNotes: readonly ("coiled-intestine" | "spread-skin")[];
};

function pickScaleBarCm(maxCm: number): number {
  const inRange = SCALE_BAR_CANDIDATES.filter((cm) => {
    const ratio = cm / maxCm;
    return ratio >= 0.12 && ratio <= 0.5;
  });
  const pool = inRange.length ? inRange : SCALE_BAR_CANDIDATES;
  let best: number = pool[0];
  let bestDiff = Math.abs(best / maxCm - 0.25);
  for (const cm of pool) {
    const diff = Math.abs(cm / maxCm - 0.25);
    if (diff < bestDiff) {
      best = cm;
      bestDiff = diff;
    }
  }
  return best;
}

function buildSpecimenMetric(id: OrganId, maxCm: number, stageMaxPx: number): ScaleSpecimenMetric {
  const spec = ORGAN_SCALES[id];
  const ratio = spec.cm / maxCm;
  const heightPx = stageMaxPx * ratio;
  return {
    id,
    cm: spec.cm,
    noteKind: spec.noteKind,
    ratio,
    heightPx,
    displayHeightPx: Math.max(3, Math.round(heightPx)),
    needsMagnifier: heightPx < MAGNIFIER_THRESHOLD_PX,
  };
}

/** 格式化厘米数值（保留一位小数且去掉多余 .0）。 */
export function formatScaleCm(cm: number): string {
  return Number.isInteger(cm) ? String(cm) : cm.toFixed(1).replace(/\.0$/, "");
}

/** 计算双器官与可选成人拳头参照的线性比例尺布局数据。 */
export function computeScaleComparison(
  primaryId: OrganId,
  referenceId: OrganId,
  showFist: boolean,
  stageMaxPx = 176,
): ScaleComparisonResult {
  const primarySpec = ORGAN_SCALES[primaryId];
  const referenceSpec = ORGAN_SCALES[referenceId];
  const maxCm = Math.max(primarySpec.cm, referenceSpec.cm, showFist ? FIST_REFERENCE_CM : 0);

  const primary = buildSpecimenMetric(primaryId, maxCm, stageMaxPx);
  const reference = buildSpecimenMetric(referenceId, maxCm, stageMaxPx);
  const fistRatio = FIST_REFERENCE_CM / maxCm;
  const fistHeightPx = stageMaxPx * fistRatio;
  const fist: ScaleFistMetric = {
    cm: FIST_REFERENCE_CM,
    ratio: fistRatio,
    heightPx: fistHeightPx,
    displayHeightPx: Math.max(3, Math.round(fistHeightPx)),
    needsMagnifier: fistHeightPx < MAGNIFIER_THRESHOLD_PX,
  };

  const barCm = pickScaleBarCm(maxCm);
  const barPercent = Math.min(55, Math.max(10, (barCm / maxCm) * 100));

  const largerCm = Math.max(primarySpec.cm, referenceSpec.cm);
  const smallerCm = Math.min(primarySpec.cm, referenceSpec.cm);
  const ratioValue = largerCm / smallerCm;
  const similar = ratioValue < 1.08;
  const timesLabel = ratioValue >= 10 ? ratioValue.toFixed(0) : ratioValue.toFixed(1).replace(/\.0$/, "");

  const largerId = primarySpec.cm >= referenceSpec.cm ? primaryId : referenceId;
  const smallerId = primarySpec.cm >= referenceSpec.cm ? referenceId : primaryId;

  const specialNotes: ("coiled-intestine" | "spread-skin")[] = [];
  for (const kind of [primarySpec.noteKind, referenceSpec.noteKind]) {
    if ((kind === "coiled-intestine" || kind === "spread-skin") && !specialNotes.includes(kind)) {
      specialNotes.push(kind);
    }
  }

  return {
    maxCm,
    primary,
    reference,
    fist,
    barCm,
    barPercent,
    similar,
    timesLabel,
    largerId,
    smallerId,
    specialNotes,
  };
}
