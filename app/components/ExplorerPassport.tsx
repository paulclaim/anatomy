"use client";

import { useId, type CSSProperties } from "react";
import {
  Activity,
  ArrowRight,
  Award,
  Brain,
  Compass,
  Dumbbell,
  Ear,
  Eye,
  HeartPulse,
  Lock,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Utensils,
  Volume2,
  Wind,
} from "lucide-react";
import {
  buildMissionText,
  getExplorerPassportCopy,
  missionNarration,
} from "../i18n/explorer-passport";
import type { Organ } from "../i18n/merge";
import type { PathwayId } from "../i18n/pathways";
import { format } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import {
  computeExplorerPassport,
  pickCuriosityMission,
  type ExplorerRankIndex,
  type LabId,
  type SquadId,
} from "../lib/explorer-badges";
import type { Narration } from "../lib/narration";
import type { PathwayProgress } from "../lib/pathway-progress";
import type { LessonProgress } from "../lib/study-state";
import { OrganArt } from "./OrganArt";

function LabIcon({ labId }: { labId: LabId }) {
  switch (labId) {
    case "heartbeat":
      return <HeartPulse size={22} aria-hidden />;
    case "pupil":
      return <Eye size={22} aria-hidden />;
    case "hearing":
      return <Ear size={22} aria-hidden />;
    case "elbow":
      return <Activity size={22} aria-hidden />;
    case "lung-atlas":
      return <Wind size={22} aria-hidden />;
  }
}

function SquadIcon({ squadId }: { squadId: SquadId }) {
  switch (squadId) {
    case "power-pump":
      return <HeartPulse size={20} aria-hidden />;
    case "super-command":
      return <Brain size={20} aria-hidden />;
    case "food-factory":
      return <Utensils size={20} aria-hidden />;
    case "mighty-movers":
      return <Dumbbell size={20} aria-hidden />;
    case "clean-guardians":
      return <Shield size={20} aria-hidden />;
  }
}

function RankIcon({ rankIndex }: { rankIndex: ExplorerRankIndex }) {
  switch (rankIndex) {
    case 0:
      return <Compass size={24} aria-hidden />;
    case 1:
      return <Sparkles size={24} aria-hidden />;
    case 2:
      return <Shield size={24} aria-hidden />;
    case 3:
      return <Trophy size={24} aria-hidden />;
  }
}

export function InteractiveLabsHub({
  locale,
  completedOrgans = [],
  canRead = false,
  onRead,
  onOpenLab,
  onOpenOrganLesson,
  organs,
}: {
  locale: string;
  completedOrgans?: readonly OrganId[];
  canRead?: boolean;
  onRead?: (item: Narration) => void;
  onOpenLab: (labId: LabId) => void;
  onOpenOrganLesson?: (organId: OrganId) => void;
  organs?: readonly Organ[];
}) {
  const headingId = useId();
  const copy = getExplorerPassportCopy(locale);
  const completedSet = new Set<OrganId>(completedOrgans);
  const mission = pickCuriosityMission(completedOrgans);
  const organName = ((locale === "zh" || locale === "en")
    ? organs?.find((item) => item.id === mission.organId)?.name
    : undefined) ?? copy.missionOrganNames[mission.organId];
  const missionText = buildMissionText(locale, mission, organName);

  const missionCtaLabel = mission.allCompleted
    ? copy.missionReviewCta
    : mission.labId
      ? copy.missionLabCta
      : copy.missionLessonCta;

  const canLaunchMission = mission.allCompleted
    ? Boolean(onOpenOrganLesson || mission.labId)
    : Boolean(mission.labId || onOpenOrganLesson);

  const handleLaunchMission = () => {
    if (mission.allCompleted) {
      if (onOpenOrganLesson) onOpenOrganLesson(mission.organId);
      else onOpenLab(mission.labId ?? "heartbeat");
      return;
    }
    if (mission.labId) {
      onOpenLab(mission.labId);
      return;
    }
    onOpenOrganLesson?.(mission.organId);
  };

  return (
    <section className="explorer-labs-hub" lang={copy.lang} aria-labelledby={headingId}>
      <div className="explorer-labs-header">
        <div>
          <h2 id={headingId}>{copy.labsSectionTitle}</h2>
          <p>{copy.labsSectionIntro}</p>
        </div>
      </div>

      <div className="explorer-mission-banner">
        <div className="explorer-mission-info">
          <span className="explorer-mission-badge">
            <Rocket size={16} aria-hidden />
            {copy.missionTitle}
          </span>
          <p>{missionText}</p>
        </div>
        <div className="study-actions explorer-mission-actions">
          <button
            type="button"
            className="explorer-mission-read"
            disabled={!canRead || !onRead}
            onClick={() => onRead?.(missionNarration(locale, missionText))}
          >
            <Volume2 size={17} aria-hidden />
            {copy.missionReadLabel}
          </button>
          <button
            type="button"
            className="study-primary explorer-mission-go"
            disabled={!canLaunchMission}
            onClick={handleLaunchMission}
          >
            {missionCtaLabel}
            <ArrowRight className="study-arrow" size={16} aria-hidden />
          </button>
        </div>
      </div>

      <div className="explorer-labs-grid">
        {copy.labs.map((lab) => {
          const done = completedSet.has(lab.organId);
          return (
            <button
              key={lab.id}
              type="button"
              className="explorer-lab-card"
              data-lab={lab.id}
              data-completed={done}
              onClick={() => onOpenLab(lab.id)}
            >
              <div className="explorer-lab-card-top">
                <span className="explorer-lab-icon">
                  <LabIcon labId={lab.id} />
                </span>
                <span className="explorer-lab-chip">{lab.badge}</span>
                <span className="explorer-lab-status" data-done={done}>
                  {done && <Star size={12} fill="currentColor" aria-hidden />}
                  {done ? copy.labDoneBadge : copy.labTryBadge}
                </span>
              </div>
              <div className="explorer-lab-card-body">
                <strong>{lab.title}</strong>
                <small>{lab.tagline}</small>
              </div>
              <span className="explorer-lab-cta">
                {lab.cta}
                <ArrowRight className="study-arrow" size={15} aria-hidden />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function PassportBadges({
  locale,
  organs,
  progressByOrgan = {},
  progressByPathway = {},
  onSelectOrgan,
}: {
  locale: string;
  organs: readonly Organ[];
  progressByOrgan?: Partial<Record<OrganId, LessonProgress | null>>;
  progressByPathway?: Partial<Record<PathwayId, PathwayProgress | null>>;
  onSelectOrgan?: (id: OrganId) => void;
}) {
  const headingId = useId();
  const copy = getExplorerPassportCopy(locale);
  const summary = computeExplorerPassport(progressByOrgan, progressByPathway);
  const completedSet = new Set<OrganId>(summary.completedOrgans);
  const organMap = new Map(organs.map((organ) => [organ.id, organ]));
  const rank = copy.ranks[summary.rankIndex];
  const rankHint = summary.nextRankStars !== null
    ? format(copy.nextRankTemplate, { stars: String(summary.nextRankStars - summary.totalStars) })
    : copy.maxRankReached;

  return (
    <section className="explorer-passport" lang={copy.lang} aria-labelledby={headingId}>
      <header className="explorer-passport-header">
        <h3 id={headingId}>{copy.passportTitle}</h3>
        <p>{copy.passportSubtitle}</p>
      </header>

      <div className="explorer-rank-card" data-rank={summary.rankIndex}>
        <div className="explorer-rank-badge">
          <span className="explorer-rank-emblem">
            <RankIcon rankIndex={summary.rankIndex} />
          </span>
          <div>
            <small>{copy.rankLabel}</small>
            <strong>{rank.title}</strong>
            <p>{rank.subtitle}</p>
          </div>
        </div>
        <dl className="explorer-passport-metrics">
          <div>
            <dt>{copy.starsLabel}</dt>
            <dd>
              <Star size={14} fill="currentColor" aria-hidden />
              {summary.totalStars} / {summary.maxStars}
            </dd>
          </div>
          <div>
            <dt>{copy.stickersLabel}</dt>
            <dd>{summary.completedCount} / {summary.totalOrgans}</dd>
          </div>
          <div>
            <dt>{copy.pathwaysLabel}</dt>
            <dd>{summary.completedPathwaysCount} / {summary.totalPathways}</dd>
          </div>
        </dl>
        <p className="explorer-rank-hint">{rankHint}</p>
      </div>

      <div className="explorer-squads-section">
        <h4>{copy.squadsTitle}</h4>
        <div className="explorer-squads-grid">
          {summary.squads.map((squad) => {
            const squadCopy = copy.squads[squad.id];
            return (
              <article
                key={squad.id}
                className="explorer-squad-card"
                data-unlocked={squad.unlocked}
                style={{ "--squad-accent": squad.accent } as CSSProperties}
              >
                <div className="explorer-squad-top">
                  <span className="explorer-squad-icon">
                    <SquadIcon squadId={squad.id} />
                  </span>
                  <div className="explorer-squad-title">
                    <strong>{squadCopy.name}</strong>
                    <span className="explorer-squad-progress">
                      {squad.unlocked ? (
                        <>
                          <Award size={14} aria-hidden />
                          {copy.squadUnlocked}
                        </>
                      ) : (
                        <>
                          <Lock size={13} aria-hidden />
                          {format(copy.squadProgressTemplate, {
                            done: String(squad.doneCount),
                            total: String(squad.totalCount),
                          })}
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <p className="explorer-squad-slogan">{squadCopy.slogan}</p>
                <ul className="explorer-squad-members">
                  {squad.organs.map((organId) => {
                    const memberLit = completedSet.has(organId);
                    const memberName = organMap.get(organId)?.name ?? copy.missionOrganNames[organId];
                    return (
                      <li key={organId} data-lit={memberLit}>
                        {memberName}
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </div>
      </div>

      <div className="explorer-stickers-section">
        <h4>{copy.stickerWallTitle}</h4>
        <p className="explorer-stickers-hint">{copy.stickerWallHint}</p>
        <div className="explorer-stickers-grid">
          {organs.map((organ) => {
            const lit = completedSet.has(organ.id);
            const status = lit ? copy.stickerLitLabel : copy.stickerLockedLabel;
            return (
              <button
                key={organ.id}
                type="button"
                className="explorer-sticker-card"
                data-unlocked={lit}
                style={{ "--organ-accent": organ.accent } as CSSProperties}
                onClick={() => onSelectOrgan?.(organ.id)}
                aria-label={format(copy.stickerAriaTemplate, { organ: organ.name, status })}
              >
                <span className="explorer-sticker-art">
                  <OrganArt organ={organ} asset="thumb" alt="" size={52} />
                  {lit && (
                    <span className="explorer-sticker-star" aria-hidden="true">
                      <Star size={12} fill="currentColor" />
                    </span>
                  )}
                </span>
                <span className="explorer-sticker-name">{organ.name}</span>
                <small className="explorer-sticker-state">{status}</small>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
