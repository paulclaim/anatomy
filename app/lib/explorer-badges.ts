import { organIds, type OrganId } from "./anatomy-data";
import { pathwayIds, type PathwayId } from "../i18n/pathways";
import type { PathwayProgress } from "./pathway-progress";
import type { LessonProgress } from "./study-state";

export type SquadId =
  | "power-pump"
  | "super-command"
  | "food-factory"
  | "mighty-movers"
  | "clean-guardians";

export type ExplorerSquad = {
  id: SquadId;
  organs: readonly OrganId[];
  accent: string;
};

export const EXPLORER_SQUADS: readonly ExplorerSquad[] = [
  {
    id: "power-pump",
    organs: ["heart", "lungs"],
    accent: "#e06d62",
  },
  {
    id: "super-command",
    organs: ["brain", "spinal-cord", "eyeball", "ear", "skin"],
    accent: "#8d6bcc",
  },
  {
    id: "food-factory",
    organs: ["stomach", "liver", "gallbladder", "pancreas", "intestine"],
    accent: "#c98c44",
  },
  {
    id: "mighty-movers",
    organs: ["skeleton", "muscles"],
    accent: "#5f9670",
  },
  {
    id: "clean-guardians",
    organs: ["kidneys", "bladder", "spleen", "thyroid"],
    accent: "#5a8bb8",
  },
] as const;

export type LabId = "heartbeat" | "pupil" | "hearing" | "elbow" | "lung-atlas";

export const LAB_IDS: readonly LabId[] = [
  "heartbeat",
  "pupil",
  "hearing",
  "elbow",
  "lung-atlas",
] as const;

const organLabMap: Partial<Record<OrganId, LabId>> = {
  heart: "heartbeat",
  eyeball: "pupil",
  ear: "hearing",
  lungs: "lung-atlas",
  skeleton: "elbow",
  muscles: "elbow",
};

const labMissionPriority: readonly OrganId[] = [
  "heart",
  "eyeball",
  "ear",
  "lungs",
  "skeleton",
  "muscles",
];

export function labForOrgan(organId: OrganId): LabId | null {
  return organLabMap[organId] ?? null;
}

export type ExplorerRankIndex = 0 | 1 | 2 | 3;

export const RANK_THRESHOLDS: readonly [number, number, number, number] = [0, 3, 10, 22];

export function computeRankIndex(totalStars: number): ExplorerRankIndex {
  if (totalStars >= RANK_THRESHOLDS[3]) return 3;
  if (totalStars >= RANK_THRESHOLDS[2]) return 2;
  if (totalStars >= RANK_THRESHOLDS[1]) return 1;
  return 0;
}

export type SquadProgress = {
  id: SquadId;
  organs: readonly OrganId[];
  accent: string;
  doneCount: number;
  totalCount: number;
  unlocked: boolean;
};

export type ExplorerPassportSummary = {
  completedOrgans: OrganId[];
  completedCount: number;
  totalOrgans: number;
  completedPathways: PathwayId[];
  completedPathwaysCount: number;
  totalPathways: number;
  squads: SquadProgress[];
  unlockedSquadsCount: number;
  totalStars: number;
  maxStars: number;
  rankIndex: ExplorerRankIndex;
  nextRankStars: number | null;
};

export function computeExplorerPassport(
  progressByOrgan: Partial<Record<OrganId, LessonProgress | null | undefined>>,
  progressByPathway: Partial<Record<PathwayId, PathwayProgress | null | undefined>>,
): ExplorerPassportSummary {
  const completedOrgans = organIds.filter((id) => (progressByOrgan[id]?.question ?? 0) >= 2);
  const completedSet = new Set<OrganId>(completedOrgans);

  const completedPathways = pathwayIds.filter((id) => Boolean(progressByPathway[id]?.completed));
  const completedPathwaysCount = completedPathways.length;

  const squads: SquadProgress[] = EXPLORER_SQUADS.map((squad) => {
    const doneCount = squad.organs.filter((id) => completedSet.has(id)).length;
    const totalCount = squad.organs.length;
    return {
      id: squad.id,
      organs: squad.organs,
      accent: squad.accent,
      doneCount,
      totalCount,
      unlocked: doneCount === totalCount,
    };
  });

  const unlockedSquadsCount = squads.filter((squad) => squad.unlocked).length;
  const totalStars = completedOrgans.length + completedPathwaysCount + unlockedSquadsCount;
  const maxStars = organIds.length + pathwayIds.length + EXPLORER_SQUADS.length;
  const rankIndex = computeRankIndex(totalStars);
  const nextRankStars = rankIndex < 3 ? RANK_THRESHOLDS[rankIndex + 1] : null;

  return {
    completedOrgans,
    completedCount: completedOrgans.length,
    totalOrgans: organIds.length,
    completedPathways,
    completedPathwaysCount,
    totalPathways: pathwayIds.length,
    squads,
    unlockedSquadsCount,
    totalStars,
    maxStars,
    rankIndex,
    nextRankStars,
  };
}

export type CuriosityMission = {
  organId: OrganId;
  labId: LabId | null;
  allCompleted: boolean;
};

export function pickCuriosityMission(completedOrgans: readonly OrganId[]): CuriosityMission {
  const completedSet = new Set<OrganId>(completedOrgans);

  for (const organId of labMissionPriority) {
    if (!completedSet.has(organId)) {
      return {
        organId,
        labId: labForOrgan(organId),
        allCompleted: false,
      };
    }
  }

  for (const organId of organIds) {
    if (!completedSet.has(organId)) {
      return {
        organId,
        labId: labForOrgan(organId),
        allCompleted: false,
      };
    }
  }

  return {
    organId: "heart",
    labId: "heartbeat",
    allCompleted: true,
  };
}
