"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { getFunctionFlow } from "../i18n/function-flow";
import type { InteractionCopy } from "../i18n/interactions";
import type { Organ } from "../i18n/merge";
import type { UiDictionary } from "../i18n/types";
import { OrganArt } from "./OrganArt";

export function FunctionAnimation({ organ, locale, copy, t }: {
  organ: Organ;
  locale: string;
  copy: InteractionCopy;
  t: UiDictionary;
}) {
  const steps = getFunctionFlow(locale, organ.id);
  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const lastStep = steps.length - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (activeStep === lastStep) setPlaying(false);
      else setActiveStep(activeStep + 1);
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [activeStep, lastStep, playing]);

  return (
    <div className="function-animation" style={{ "--flow-accent": organ.accent } as React.CSSProperties}>
      <div className="function-animation-stage">
        <div className="function-animation-art"><OrganArt organ={organ} asset="organ" alt="" /></div>
        <ol className="function-steps" data-playing={playing}>
          {steps.map((step, index) => (
            <li key={step} data-current={index === activeStep} data-done={index < activeStep}>
              <button type="button" aria-current={index === activeStep ? "step" : undefined}
                onClick={() => { setActiveStep(index); setPlaying(false); }}>
                <span aria-hidden>{index + 1}</span>{step}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="study-actions animation-actions">
        <button type="button" onClick={() => {
          if (!playing && activeStep === lastStep) setActiveStep(0);
          setPlaying(!playing);
        }}>{playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
          {playing ? t.narration.pause : t.cards.playAnimation}
        </button>
        <button type="button" onClick={() => { setActiveStep(0); setPlaying(true); }}>
          <RotateCcw size={16} aria-hidden /> {copy.replayAnimation}
        </button>
      </div>
    </div>
  );
}
