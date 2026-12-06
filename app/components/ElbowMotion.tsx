"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, CupSoda, Volume2 } from "lucide-react";
import { getElbowCopy } from "../i18n/elbow-motion";
import { drawElbow } from "../lib/draw-elbow";
import { elbowDiagram, elbowGripPoint, elbowPointerAngle, elbowStructures, moveElbowFlexion, type ElbowStructure } from "../lib/elbow-motion";
import type { Narration } from "../lib/narration";
import { LearningPage } from "./LearningPages";

const { width, height, joint, forearmLength, maxFlexion } = elbowDiagram;

export function elbowStructureNarration(locale: string, part: ElbowStructure): Narration {
  const copy = getElbowCopy(locale);
  const [name, detail] = copy.structure[part];
  const sep = copy.lang === "zh" ? "。 " : ". ";
  return {
    id: `elbow:${part}`,
    kind: "structure",
    title: name,
    text: `${name}${sep}${detail}`,
    lang: copy.lang === "zh" ? "zh-CN" : "en-US",
  };
}

export function ElbowMotion({
  locale,
  backLabel,
  onBack,
  canRead = true,
  onAutoRead,
  onRead,
}: {
  locale: string;
  backLabel: string;
  onBack: () => void;
  canRead?: boolean;
  childrenMode?: boolean;
  onAutoRead?: (item: Narration) => void;
  onRead?: (item: Narration) => void;
}) {
  const copy = getElbowCopy(locale);
  const [flexion, setFlexion] = useState(0);
  const [selected, setSelected] = useState<ElbowStructure>("biceps");
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; pointerAngle: number; flexion: number } | null>(null);
  const angleId = useId();
  const [name, detail] = copy.structure[selected];
  const grip = elbowGripPoint(flexion);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.setTransform(2, 0, 0, 2, 0, 0);
    drawElbow(context, flexion, selected);
  }, [flexion, selected]);

  function getPointerAngle(event: PointerEvent): number | null {
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds || !bounds.width || !bounds.height) return null;
    return elbowPointerAngle(
      (event.clientX - bounds.left) / bounds.width * width,
      (event.clientY - bounds.top) / bounds.height * height,
    );
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current) return;
    const angle = getPointerAngle(event);
    if (angle === null) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch { /* Continue dragging with element events if capture fails. */ }
    drag.current = { pointerId: event.pointerId, pointerAngle: angle, flexion };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (active?.pointerId !== event.pointerId) return;
    const angle = getPointerAngle(event);
    if (angle === null) return;
    active.flexion = moveElbowFlexion(active.flexion, active.pointerAngle, angle);
    active.pointerAngle = angle;
    setFlexion(Math.round(active.flexion));
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch { /* Pointer capture may already have been released. */ }
    }
  }

  const dragHandlers = {
    onPointerDown: startDrag,
    onPointerMove: moveDrag,
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag,
    onLostPointerCapture: finishDrag,
  };

  function selectPart(part: ElbowStructure) {
    setSelected(part);
    onAutoRead?.(elbowStructureNarration(locale, part));
  }

  return (
    <LearningPage title={copy.title} headingLang={copy.lang} className="elbow-motion">
      <div className="study-actions course-return">
        <button type="button" onClick={onBack}><ArrowLeft className="study-arrow" size={16} aria-hidden />{backLabel}</button>
      </div>
      <div className="elbow-layout" lang={copy.lang} dir="ltr">
        <div className="elbow-workbench">
          <p id={`${angleId}-hint`}>{copy.instruction}</p>
          <div ref={stage} className="elbow-stage">
            <canvas ref={canvas} width={width * 2} height={height * 2} role="img" aria-label={copy.diagram} />
            <div className="elbow-drag-area" aria-hidden="true"
              style={{ left: `${joint.x / width * 100}%`, top: `${joint.y / height * 100}%`,
                width: `${68 / width * 100}%`, height: `${(forearmLength + 28) / height * 100}%`,
                transform: `translateX(-50%) rotate(${-flexion}deg)` }}
              {...dragHandlers} />
            <div className="elbow-drag-area" aria-hidden="true"
              style={{ left: `${(grip.x + 2) / width * 100}%`, top: `${(grip.y - 60) / height * 100}%`,
                width: `${70 / width * 100}%`, height: `${68 / height * 100}%` }}
              {...dragHandlers} />
          </div>
          <div className="elbow-controls">
            <label htmlFor={angleId}>{copy.angle}</label><span aria-hidden="true">{flexion}°</span>
            <input id={angleId} type="range" min={0} max={maxFlexion} value={flexion}
              aria-valuetext={`${flexion}°`} aria-describedby={`${angleId}-hint`}
              onChange={(event) => setFlexion(event.currentTarget.valueAsNumber)} />
            <div className="study-actions">
              <button type="button" onClick={() => setFlexion(0)}>{copy.straight}</button>
              <button type="button" className="study-primary" onClick={() => setFlexion(maxFlexion)}>
                <CupSoda size={16} aria-hidden />{copy.lift}
              </button>
            </div>
          </div>
        </div>
        <div className="elbow-details">
          <div className="elbow-annotation" role="status" aria-atomic="true">
            <h2>{name}</h2><p>{detail}</p>
          </div>
          <div className="study-actions" style={{ marginTop: 12 }}>
            <button type="button" disabled={!canRead || !onRead}
              onClick={() => onRead?.(elbowStructureNarration(locale, selected))}>
              <Volume2 size={16} aria-hidden />
              {copy.lang === "zh" ? "听讲解" : "Listen"}
            </button>
          </div>
          <div className="elbow-parts" role="group" aria-label={copy.markers}>
            {elbowStructures.map((part) => (
              <button key={part} type="button" data-part={part} aria-pressed={selected === part} onClick={() => selectPart(part)}>
                <span aria-hidden="true" />{copy.structure[part][0]}
              </button>
            ))}
          </div>
          <a className="study-source" href="https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs">{copy.source}</a>
        </div>
      </div>
    </LearningPage>
  );
}
