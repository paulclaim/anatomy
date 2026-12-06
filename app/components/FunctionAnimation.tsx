"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { getLocale } from "../i18n/config";
import { getFunctionFlow } from "../i18n/function-flow";
import type { InteractionCopy } from "../i18n/interactions";
import type { Organ } from "../i18n/merge";
import type { UiDictionary } from "../i18n/types";
import type { Narration } from "../lib/narration";
import { OrganArt } from "./OrganArt";

const AUTO_STEP_DELAY_MS = 3200;

export function functionStepNarration(organ: Organ, locale: string, stepIndex: number): Narration {
  const steps = getFunctionFlow(locale, organ.id);
  const safeIndex = Math.min(Math.max(0, stepIndex), steps.length - 1);
  const text = steps[safeIndex] ?? "";
  return {
    id: `function:${organ.id}:${safeIndex}`,
    kind: "lesson",
    title: `${organ.name} · ${safeIndex + 1}`,
    text,
    lang: getLocale(locale).intl.replace("_", "-"),
  };
}

export function FunctionAnimation({
  organ,
  locale,
  copy,
  t,
  canRead = true,
  onAutoRead,
  onRead,
}: {
  organ: Organ;
  locale: string;
  copy: InteractionCopy;
  t: UiDictionary;
  canRead?: boolean;
  childrenMode?: boolean;
  onAutoRead?: (item: Narration) => void;
  onRead?: (item: Narration) => void;
}) {
  const steps = getFunctionFlow(locale, organ.id);
  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : true,
  );
  const lastStep = steps.length - 1;
  const didInitReadRef = useRef(false);
  const onAutoReadRef = useRef(onAutoRead);

  useEffect(() => {
    onAutoReadRef.current = onAutoRead;
  }, [onAutoRead]);

  useEffect(() => {
    if (didInitReadRef.current) return;
    didInitReadRef.current = true;
    if (playing) {
      onAutoReadRef.current?.(functionStepNarration(organ, locale, activeStep));
    }
  }, [activeStep, locale, organ, playing]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (activeStep === lastStep) {
        setPlaying(false);
      } else {
        const nextStep = activeStep + 1;
        setActiveStep(nextStep);
        onAutoReadRef.current?.(functionStepNarration(organ, locale, nextStep));
      }
    }, AUTO_STEP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [activeStep, lastStep, locale, organ, playing]);

  function selectStep(index: number) {
    setActiveStep(index);
    setPlaying(false);
    onAutoRead?.(functionStepNarration(organ, locale, index));
  }

  function togglePlay() {
    if (!playing && activeStep === lastStep) {
      setActiveStep(0);
      setPlaying(true);
      onAutoRead?.(functionStepNarration(organ, locale, 0));
      return;
    }
    if (!playing) {
      onAutoRead?.(functionStepNarration(organ, locale, activeStep));
    }
    setPlaying(!playing);
  }

  function replay() {
    setActiveStep(0);
    setPlaying(true);
    onAutoRead?.(functionStepNarration(organ, locale, 0));
  }

  return (
    <div className="function-animation" style={{ "--flow-accent": organ.accent } as React.CSSProperties}>
      <div className="function-animation-stage">
        <div className="function-animation-art"><OrganArt organ={organ} asset="organ" alt="" /></div>
        <ol className="function-steps" data-playing={playing}>
          {steps.map((step, index) => (
            <li key={step} data-current={index === activeStep} data-done={index < activeStep}>
              <button type="button" aria-current={index === activeStep ? "step" : undefined}
                onClick={() => selectStep(index)}>
                <span aria-hidden>{index + 1}</span>{step}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="study-actions animation-actions">
        <button type="button" onClick={togglePlay}>
          {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
          {playing ? t.narration.pause : t.cards.playAnimation}
        </button>
        <button type="button" onClick={replay}>
          <RotateCcw size={16} aria-hidden /> {copy.replayAnimation}
        </button>
        <button type="button" disabled={!canRead || !onRead}
          onClick={() => onRead?.(functionStepNarration(organ, locale, activeStep))}>
          <Volume2 size={16} aria-hidden />
          {t.narration.play}
        </button>
      </div>
    </div>
  );
}
