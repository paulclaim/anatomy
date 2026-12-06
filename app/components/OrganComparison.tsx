"use client";

import { useId, useState, type CSSProperties } from "react";
import type { Organ } from "../i18n/merge";
import { getScaleComparisonCopy, type ScaleComparisonCopy } from "../i18n/scale-comparison";
import { format, type UiDictionary } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { computeScaleComparison, formatScaleCm, type ScaleFistMetric, type ScaleSpecimenMetric } from "../lib/organ-scale";
import { OrganArt } from "./OrganArt";

export function Measure({ children }: { children: string }) {
  return <bdi dir={/^[\d(]/.test(children.trim()) ? "ltr" : "auto"}>{children}</bdi>;
}

function FistGlyph() {
  return (
    <svg className="fist-silhouette" viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M21 26v-7a4.5 4.5 0 0 1 9 0v6m0-7a4.5 4.5 0 0 1 9 0v7m0-6a4.5 4.5 0 0 1 9 0v10c0 1.4.4 2.5.7 3.7.4 1.6.3 3.4-.2 5.1-1.9 6.5-6.6 11.2-13.5 11.2h-4.4c-5.8 0-10.3-3.1-12.5-8.4l-3.4-8.4a4.2 4.2 0 0 1 7.6-3.6l2 4.2V26Z"
        fill="rgba(211, 166, 128, 0.24)"
        stroke="#8b6953"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 28h19.5c2.2 0 4 1.8 4 4s-1.8 4-4 4H26"
        fill="none"
        stroke="#8b6953"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ScaleOrganColumn({
  item,
  metric,
  copy,
}: {
  item: Organ;
  metric: ScaleSpecimenMetric;
  copy: ScaleComparisonCopy;
}) {
  return (
    <div className="scale-column">
      <div className="scale-figure-slot">
        {metric.needsMagnifier ? (
          <div className="scale-magnifier-wrap">
            <span className="scale-magnifier" title={copy.magnifiedBadge}>
              <OrganArt organ={item} asset="thumb" alt="" size={38} />
            </span>
            <span className="scale-tether" aria-hidden="true" />
            <span
              className="scale-true-chip"
              style={{ height: `${metric.displayHeightPx}px`, "--specimen-accent": item.accent } as CSSProperties}
              aria-hidden="true"
            />
          </div>
        ) : (
          <div
            className="scale-specimen-box"
            style={{
              width: `${Math.max(28, metric.displayHeightPx)}px`,
              height: `${metric.displayHeightPx}px`,
            }}
          >
            <OrganArt organ={item} asset="organ" alt="" size={180} />
          </div>
        )}
      </div>
      <div className="scale-column-meta">
        <strong>{item.name}</strong>
        <small>{format(copy.approxCm, { cm: formatScaleCm(metric.cm) })}</small>
      </div>
    </div>
  );
}

function ScaleFistColumn({ metric, copy }: { metric: ScaleFistMetric; copy: ScaleComparisonCopy }) {
  return (
    <div className="scale-column scale-column-fist">
      <div className="scale-figure-slot">
        {metric.needsMagnifier ? (
          <div className="scale-magnifier-wrap">
            <span className="scale-magnifier scale-magnifier-fist" title={copy.magnifiedBadge}>
              <FistGlyph />
            </span>
            <span className="scale-tether" aria-hidden="true" />
            <span
              className="scale-true-chip scale-true-chip-fist"
              style={{ height: `${metric.displayHeightPx}px` }}
              aria-hidden="true"
            />
          </div>
        ) : (
          <div
            className="scale-fist-box"
            style={{
              width: `${Math.max(28, metric.displayHeightPx)}px`,
              height: `${metric.displayHeightPx}px`,
            }}
          >
            <FistGlyph />
          </div>
        )}
      </div>
      <div className="scale-column-meta">
        <strong>{copy.fistShort}</strong>
        <small>{format(copy.approxCm, { cm: formatScaleCm(metric.cm) })}</small>
      </div>
    </div>
  );
}

export function OrganComparison({
  organ,
  reference,
  options,
  onSelectReference,
  t,
  locale = "en",
  hasComparisonIllustration = false,
  comparisonTitle = "",
}: {
  organ: Organ;
  reference: Organ;
  options?: Organ[];
  onSelectReference?: (id: OrganId) => void;
  t: UiDictionary;
  locale?: string;
  hasComparisonIllustration?: boolean;
  comparisonTitle?: string;
}) {
  const selectId = useId();
  const [preferredTab, setPreferredTab] = useState<"scale" | "art">("scale");
  const [showFist, setShowFist] = useState(true);
  const activeTab = hasComparisonIllustration ? preferredTab : "scale";
  const scaleCopy = getScaleComparisonCopy(locale);
  const scale = computeScaleComparison(organ.id, reference.id, showFist);
  const namesById: Partial<Record<OrganId, string>> = {
    [organ.id]: organ.name,
    [reference.id]: reference.name,
  };
  const summary = scale.similar
    ? format(scaleCopy.similarSummary, { first: organ.name, second: reference.name })
    : format(scaleCopy.ratioSummary, {
        larger: namesById[scale.largerId] ?? organ.name,
        smaller: namesById[scale.smallerId] ?? reference.name,
        times: scale.timesLabel,
      });

  const choices = options?.filter((item) => item.id !== organ.id) ?? [];
  const rows = [
    { label: t.nav.systems, current: organ.system, other: reference.system },
    { label: t.compare.primaryRole, current: organ.function, other: reference.function },
    { label: t.info.size, current: organ.size, other: reference.size },
    { label: t.info.weight, current: organ.weight, other: reference.weight },
    { label: t.info.location, current: organ.location, other: reference.location },
    { label: t.info.bloodSupply, current: organ.bloodSupply, other: reference.bloodSupply },
  ];

  return (
    <>
      <div className="comparison-controls">
        {onSelectReference && choices.length > 0 && (
          <div className="comparison-picker">
            <label htmlFor={selectId}>{t.compare.reference}</label>
            <select id={selectId} value={reference.id} onChange={(event) => onSelectReference(event.target.value as OrganId)}>
              {choices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.system}
                </option>
              ))}
            </select>
          </div>
        )}
        {hasComparisonIllustration && (
          <div className="comparison-view-tabs" role="group" aria-label={scaleCopy.viewModeLabel}>
            <button
              type="button"
              aria-pressed={activeTab === "scale"}
              onClick={() => setPreferredTab("scale")}
            >
              {scaleCopy.trueScaleTab}
            </button>
            <button
              type="button"
              aria-pressed={activeTab === "art"}
              onClick={() => setPreferredTab("art")}
            >
              {scaleCopy.artworkTab}
            </button>
          </div>
        )}
      </div>

      {activeTab === "art" && hasComparisonIllustration ? (
        <figure className="modal-figure comparison-illustration">
          <OrganArt organ={organ} asset="compare" alt={comparisonTitle} size={720} />
        </figure>
      ) : (
        <section className="true-scale-stage" lang={scaleCopy.lang} aria-label={t.compare.scale}>
          <div className="true-scale-header">
            <p className="true-scale-summary">{summary}</p>
            <button
              type="button"
              className="fist-toggle"
              aria-pressed={showFist}
              onClick={() => setShowFist((value) => !value)}
            >
              {scaleCopy.fistToggle}
            </button>
          </div>

          <div className="true-scale-canvas">
            <ScaleOrganColumn item={organ} metric={scale.primary} copy={scaleCopy} />
            <ScaleOrganColumn item={reference} metric={scale.reference} copy={scaleCopy} />
            {showFist && <ScaleFistColumn metric={scale.fist} copy={scaleCopy} />}
          </div>

          <div className="true-scale-footer">
            <div className="true-scale-ruler">
              <span
                className="true-scale-bar"
                style={{ width: `${scale.barPercent}%` }}
                aria-hidden="true"
              />
              <span>{format(scaleCopy.scaleBarLabel, { cm: formatScaleCm(scale.barCm) })}</span>
            </div>
            {(scale.primary.needsMagnifier || scale.reference.needsMagnifier || (showFist && scale.fist.needsMagnifier)) && (
              <span className="true-scale-badge">{scaleCopy.magnifiedBadge}</span>
            )}
          </div>

          {scale.specialNotes.length > 0 && (
            <ul className="true-scale-notes">
              {scale.specialNotes.map((kind) => (
                <li key={kind}>{kind === "coiled-intestine" ? scaleCopy.coiledNote : scaleCopy.skinNote}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      <table className="organ-comparison">
        <thead>
          <tr>
            <td />
            {[organ, reference].map((item) => (
              <th key={item.id} scope="col">
                <OrganArt organ={item} asset="thumb" alt="" size={64} />
                {item.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, current, other }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td><Measure>{current}</Measure></td>
              <td><Measure>{other}</Measure></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
