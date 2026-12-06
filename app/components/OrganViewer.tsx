"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  Box,
  CircleDashed,
  Layers3,
  RotateCcw,
  ScanLine,
  Search,
  Crosshair,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { HeartDiagram } from "./HeartDiagram";
import { OrganArt } from "./OrganArt";
import { StructureQuiz, type QuizPresentation } from "./StructureQuiz";
import type { ViewerCopy } from "../i18n/viewer";
import type { Hotspot, Organ } from "../i18n/merge";
import { format, type UiDictionary } from "../i18n/types";
import type { AnatomyViewer } from "../lib/three/viewer";
import type { SectionSnapshot } from "../lib/section-math";
import { prefersIllustratedView, subscribeToViewPreference, type ViewMode } from "../lib/illustrated-view";
import { describeStructure, type Narration } from "../lib/narration";

type Props = {
  organ: Organ;
  t: UiDictionary;
  copy: ViewerCopy;
  openModelLabel: string;
  illustratedLabel: string;
  mode: ViewMode | null;
  onModeChange: (mode: ViewMode) => void;
  keyboardHint: string;
  autoRotate: boolean;
  onAutoRotate: (enabled: boolean) => void;
  compare: boolean;
  onCompare: () => void;
  quizActive: boolean;
  reviewId: string | null;
  onQuizExit: () => void;
  childrenMode: boolean;
  onStructureSelect: (hotspot: Hotspot) => void;
  onOrganClick: () => void;
  onNarrate: (content: Narration) => void;
  onRead: (content: Narration) => void;
};

/** `?authoring=1` is read from the URL without a hydration mismatch. */
function useAuthoringFlag() {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("authoring") === "1",
    () => false,
  );
}

export function OrganViewer({ organ, t, copy, openModelLabel, illustratedLabel, mode, onModeChange, keyboardHint, autoRotate, onAutoRotate, compare, onCompare, quizActive, reviewId, onQuizExit, childrenMode, onStructureSelect, onOrganClick, onNarrate, onRead }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const modelHintId = useId();
  const sectionSliderId = useId();
  const mountRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewer | null>(null);
  const organRef = useRef(organ);
  const autoRotateRef = useRef(autoRotate);
  const quizActiveRef = useRef(quizActive && organ.id !== "heart");
  const canvasLabelRef = useRef(t.viewer.canvas);
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const [load, setLoad] = useState<{ id: Organ["id"]; status: "loading" | "ready" | "error"; progress: number }>(
    { id: organ.id, status: "loading", progress: 0 },
  );
  const [slowLoad, setSlowLoad] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [diagramSelection, setDiagramSelection] = useState<string | undefined>();
  const pendingLoad = useRef<AbortController | null>(null);
  const prefersIllustration = useSyncExternalStore(subscribeToViewPreference, prefersIllustratedView, () => true);
  const wantsModel = mode ? mode === "model" : !prefersIllustration;
  const status = !wantsModel ? "illustration"
    : load.id === organ.id || load.status === "error" ? load.status : "loading";
  const isHeart = organ.id === "heart";
  const showDiagram = isHeart && (quizActive || status === "illustration" || status === "error");
  const presentation: QuizPresentation = isHeart ? "diagram" : status === "ready" ? "model" : "descriptions";
  const twoDimensional = showDiagram || status === "illustration" || status === "error" || (quizActive && presentation !== "model");
  const diagramSpot = organ.hotspots.find((spot) => spot.id === diagramSelection);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [sectionState, setSectionState] = useState<SectionSnapshot>({
    enabled: false,
    axis: "coronal",
    depth: 50,
  });

  // Opt-in coordinate probe for placing hotspots — not a user-facing feature.
  const authoring = useAuthoringFlag();
  const authoringRef = useRef(authoring);
  const [authorPoint, setAuthorPoint] = useState<{ x: number; y: number; z: number } | null>(null);
  const [copied, setCopied] = useState(false);

  // The viewer captures its callbacks once, so live handlers go through refs.
  const pickRef = useRef<(hotspot: Hotspot) => void>(() => {});
  const structureSelectRef = useRef(onStructureSelect);
  useEffect(() => { structureSelectRef.current = onStructureSelect; }, [onStructureSelect]);
  const organClickRef = useRef(onOrganClick);
  useEffect(() => { organClickRef.current = onOrganClick; }, [onOrganClick]);
  const authorRef = useRef<(point: { x: number; y: number; z: number }) => void>(() => {});
  useEffect(() => {
    authorRef.current = setAuthorPoint;
  }, []);
  useEffect(() => {
    authoringRef.current = authoring;
  }, [authoring]);

  // A typical organ is ready well inside a second — flashing a loading panel for
  // that hides the preview. Show progress for slower loads only.
  useEffect(() => {
    if (status !== "loading") return;
    const timer = window.setTimeout(() => setSlowLoad(true), 900);
    return () => window.clearTimeout(timer);
  }, [status, organ.id, attempt]);

  useEffect(() => {
    organRef.current = organ;
  }, [organ]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => { quizActiveRef.current = quizActive && presentation === "model"; }, [quizActive, presentation]);

  useEffect(() => {
    canvasLabelRef.current = t.viewer.canvas;
    viewerRef.current?.setCanvasLabel(t.viewer.canvas);
  }, [t.viewer.canvas]);

  const startLoad = useCallback((viewer: AnatomyViewer, current: Organ, model: string) => {
    pendingLoad.current?.abort();
    const controller = new AbortController();
    pendingLoad.current = controller;
    const { signal } = controller;
    setLoad({ id: current.id, status: "loading", progress: 0 });
    setSlowLoad(false);

    const finish = (status: "ready" | "error") => {
      if (signal.aborted || viewerRef.current !== viewer || organRef.current.id !== current.id) return;
      setLoad({ id: current.id, status, progress: status === "ready" ? 1 : 0 });
      controller.abort();
    };
    const deadline = window.setTimeout(() => finish("error"), 30000);
    signal.addEventListener("abort", () => window.clearTimeout(deadline), { once: true });
    void viewer.setOrgan(model, current.hotspots, current.accent, current.section).then(
      () => finish("ready"),
      () => finish("error"),
    );
  }, []);

  useEffect(() => {
    if (!wantsModel) return;
    let cancelled = false;
    let viewer: AnatomyViewer | null = null;
    let canvas: HTMLCanvasElement | null = null;
    const mount = mountRef.current;

    const fail = () => {
      if (cancelled) return;
      pendingLoad.current?.abort();
      canvas?.removeEventListener("webglcontextlost", fail);
      viewer?.dispose();
      viewer = null;
      viewerRef.current = null;
      mount?.replaceChildren();
      setLoad({ id: organRef.current.id, status: "error", progress: 0 });
    };

    if (mount) {
      void import("../lib/three/viewer").then(({ AnatomyViewer: Viewer }) => {
        if (cancelled) return;
        viewer = new Viewer(mount, {
          onSelect: (hotspot) => {
            setSelected(hotspot);
            if (hotspot) structureSelectRef.current(hotspot);
          },
          onOrganClick: () => organClickRef.current(),
          onLoading: (isLoading, value) => {
            if (isLoading && !pendingLoad.current?.signal.aborted) {
              setLoad((current) => current.status === "loading" ? { ...current, progress: value } : current);
            }
          },
          onPick: (hotspot) => pickRef.current(hotspot),
          onAuthorPoint: (point) => authorRef.current(point),
          onSectionChange: setSectionState,
        });
        viewerRef.current = viewer;
        canvas = mount.querySelector("canvas");
        canvas?.addEventListener("webglcontextlost", fail, { once: true });
        viewer.setCanvasLabel(canvasLabelRef.current);
        viewer.setAutoRotate(autoRotateRef.current && !quizActiveRef.current);
        viewer.setQuizMode(quizActiveRef.current);
        viewer.setAuthoring(authoringRef.current);
        const current = organRef.current;
        const model = attempt ? `${current.model}?retry=${attempt}` : current.model;
        startLoad(viewer, current, model);
      }).catch(fail);
    }

    return () => {
      cancelled = true;
      pendingLoad.current?.abort();
      canvas?.removeEventListener("webglcontextlost", fail);
      viewerRef.current = null;
      viewer?.dispose();
    };
  }, [attempt, startLoad, wantsModel]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (viewer) startLoad(viewer, organ, organ.model);
  }, [organ, startLoad]);

  useEffect(() => viewerRef.current?.setAutoRotate(autoRotate && !quizActive && !twoDimensional),
    [autoRotate, quizActive, twoDimensional]);
  useEffect(() => {
    const modelQuiz = quizActive && presentation === "model";
    viewerRef.current?.setQuizMode(modelQuiz);
    const canvas = mountRef.current?.querySelector("canvas");
    if (modelQuiz) canvas?.setAttribute("aria-describedby", modelHintId);
    else canvas?.removeAttribute("aria-describedby");
  }, [quizActive, presentation, modelHintId]);
  const focusModel = useCallback(() => mountRef.current?.querySelector("canvas")?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (!quizActive || !sectionRef.current) return;
    const controls = document.querySelector<HTMLElement>(".narration-panel");
    sectionRef.current.style.scrollMarginTop = `${(controls?.offsetHeight ?? 0) + 20}px`;
    sectionRef.current.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [quizActive]);
  useEffect(() => viewerRef.current?.setAuthoring(authoring), [authoring]);


  // The viewer drives the callout's position directly, so a spinning model
  // never costs a React render.
  const calloutRef = useCallback((node: HTMLDivElement | null) => {
    viewerRef.current?.attachCallout(node);
  }, []);

  const showModel = () => {
    setLoad({ id: organ.id, status: "loading", progress: 0 });
    setActiveTool(null);
    setSectionState((current) => ({ ...current, enabled: false }));
    onModeChange("model");
  };

  const handleTool = (tool: string) => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    if (tool === "rotate") onAutoRotate(!autoRotate);
    if (tool === "zoom") viewer.zoom(-1);
    if (tool === "isolate") setActiveTool(viewer.toggleIsolate() ? tool : null);
    if (tool === "section") viewer.toggleCrossSection();
    if (tool === "layers") setActiveTool(viewer.toggleLayers() ? tool : null);
    if (tool === "compare") onCompare();
    if (tool === "reset") {
      viewer.reset();
      setActiveTool(null);
    }
  };

  const tools = [
    { id: "rotate", label: t.tools.rotate, icon: RotateCcw },
    { id: "zoom", label: t.tools.zoom, icon: Search },
    { id: "isolate", label: t.tools.isolate, icon: CircleDashed },
    { id: "section", label: t.tools.section, icon: ScanLine },
    { id: "layers", label: t.tools.layers, icon: Layers3 },
    { id: "compare", label: t.tools.compare, icon: Box },
    { id: "reset", label: t.tools.reset, icon: RotateCcw },
  ];

  return (
    <section className={`viewer-shell${twoDimensional ? " viewer-2d" : ""}`} ref={sectionRef}
      aria-label={format(t.viewer.title, { organ: organ.name })}
      onKeyDown={(event) => {
        if (!quizActive || event.key !== "Escape" || (event.target instanceof Element && event.target.closest("dialog"))) return;
        event.preventDefault();
        onQuizExit();
      }}>
      {!twoDimensional && <div className="viewer-glow" style={{ "--organ-accent": organ.accent } as React.CSSProperties} />}
      <div ref={mountRef} className="three-mount" hidden={twoDimensional} />

      {!twoDimensional && <div className="viewer-tools" aria-label={t.tools.label}>
        {tools.map(({ id, label, icon: Icon }) => {
          const pressed = id === "section" ? sectionState.enabled : activeTool === id || (id === "compare" && compare);
          return (
            <button
              key={id}
              type="button"
              className={`tool-button${pressed ? " active" : ""}`}
              onClick={() => handleTool(id)}
              disabled={status !== "ready" || (quizActive && id === "section")}
              tabIndex={quizActive ? -1 : 0}
              aria-pressed={pressed}
              title={label}
            >
              <Icon size={19} strokeWidth={1.65} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>}

      {sectionState.enabled && !quizActive && !twoDimensional && status === "ready" && (
        <div className="section-controls" role="region" aria-label={copy.sectionControls}>
          <div className="section-axes" role="group" aria-label={copy.sectionPlane}>
            {(
              [
                ["coronal", copy.axisCoronal],
                ["sagittal", copy.axisSagittal],
                ["axial", copy.axisAxial],
              ] as const
            ).map(([axis, label]) => (
              <button
                key={axis}
                type="button"
                aria-pressed={sectionState.axis === axis}
                onClick={() => viewerRef.current?.setSectionAxis(axis)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="section-depth">
            <label htmlFor={sectionSliderId}>{copy.sectionDepth}</label>
            <input
              id={sectionSliderId}
              type="range"
              min={0}
              max={100}
              step={1}
              value={sectionState.depth}
              aria-valuetext={format(copy.depthValue, { depth: String(sectionState.depth) })}
              style={{ "--slider-progress": `${sectionState.depth}%` } as CSSProperties}
              onChange={(event) => viewerRef.current?.setSectionDepth(event.currentTarget.valueAsNumber)}
            />
            <output htmlFor={sectionSliderId}>{sectionState.depth}%</output>
          </div>
        </div>
      )}

      {!quizActive && !twoDimensional && (
      <aside className="tip-note" aria-label={t.viewer.tip}>
        <span><Sparkles size={15} /> {t.viewer.tip}</span>
        <p>{t.viewer.tipDrag}<br />{t.viewer.tipScroll}<br />{t.viewer.tipClick}</p>
      </aside>
      )}

      {selected && !quizActive && !twoDimensional && (
        <div className={`hotspot-callout ${childrenMode ? "children-callout" : ""}`} ref={calloutRef} data-side="right">
          <div className="callout-body" style={{ "--hotspot-color": selected.color } as React.CSSProperties}>
            <button className="callout-close" type="button" onClick={() => viewerRef.current?.clearSelection()} aria-label={t.modal.close}>
              <X size={13} />
            </button>
            <b>{selected.label}</b>
            <small>{childrenMode && selected.childDetail ? selected.childDetail : selected.detail}</small>
            <button className="callout-listen" type="button" onClick={() => onRead(describeStructure(organ, selected, childrenMode))}><Volume2 size={14} aria-hidden />{t.narration.replay}</button>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="model-recovery">
          <p role="status">{copy.modelError}</p>
          <button type="button" onClick={() => {
            showModel();
            setAttempt((value) => value + 1);
          }}>{copy.retryModel}</button>
        </div>
      )}

      {!quizActive && status !== "error" && (
        <button type="button" className="diagram-toggle" onClick={() => {
          if (!wantsModel) showModel();
          else onModeChange("illustration");
        }}>
          {!wantsModel ? openModelLabel : isHeart ? copy.heartDiagram : illustratedLabel}
        </button>
      )}

      {showDiagram && !quizActive && (
        <>
          <HeartDiagram organ={organ} title={copy.heartDiagram} selected={diagramSelection} onPick={(spot) => {
            setDiagramSelection(spot.id);
            onStructureSelect(spot);
          }} />
          {diagramSpot && <div className="diagram-detail" role="status">
            <strong>{diagramSpot.label}</strong>
            <span>{(childrenMode ? diagramSpot.childDetail : undefined) ?? diagramSpot.detail}</span>
            <button type="button" onClick={() => onRead(describeStructure(organ, diagramSpot, childrenMode))}>{t.narration.replay}</button>
          </div>}
        </>
      )}

      {twoDimensional && !isHeart && !quizActive && (
        <figure className="fallback-organ">
          <OrganArt organ={organ} asset="organ" alt={organ.name} />
        </figure>
      )}

      {/* A visible list accompanies the 2D illustration; the 3D canvas has a text equivalent. */}
      {!quizActive && <ul className={twoDimensional && !isHeart ? "fallback-structures" : "hotspot-index"} aria-label={t.viewer.structures}>
        {organ.hotspots.map((hotspot) => (
          <li key={hotspot.id}><strong>{hotspot.label}</strong>: {(childrenMode ? hotspot.childDetail : undefined) ?? hotspot.detail}</li>
        ))}
      </ul>}

      {quizActive && (
        <StructureQuiz
          key={`${organ.id}:${reviewId ?? "full"}`}
          organ={organ}
          reviewId={reviewId}
          t={t}
          copy={copy}
          presentation={presentation}
          keyboardHint={keyboardHint}
          modelHintId={modelHintId}
          focusModel={focusModel}
          pickRef={pickRef}
          flash={(id, correct) => viewerRef.current?.flash(id, correct)}
          screenY={(id) => viewerRef.current?.hotspotScreenY(id) ?? null}
          childrenMode={childrenMode}
          onExit={onQuizExit}
          onNarrate={onNarrate}
          onRead={onRead}
        />
      )}

      {authoring && !twoDimensional && (
        <div className="authoring-panel">
          <span><Crosshair size={13} /> authoring</span>
          {authorPoint ? (
            <>
              <code>{`{ id: "", ta: "", position: [${authorPoint.x}, ${authorPoint.y}, ${authorPoint.z}], color: "#ee7c6a" },`}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(`{ id: "", ta: "", position: [${authorPoint.x}, ${authorPoint.y}, ${authorPoint.z}], color: "#ee7c6a" },`)
                    .then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1200); });
                }}
              >
                {copied ? "copied" : "copy"}
              </button>
            </>
          ) : (
            <code>click the model to sample a point</code>
          )}
        </div>
      )}

      {status === "loading" && !twoDimensional && (
        <figure className="model-preview" aria-hidden="true"><OrganArt organ={organ} asset="organ" alt="" /></figure>
      )}
      {status === "loading" && slowLoad && !twoDimensional && (
        <div className="model-loader" role="status" aria-live="polite">
          <strong>{format(t.viewer.loading, { organ: organ.name })}</strong>
          <span>{Math.max(8, Math.round(load.progress * 100))}%</span>
        </div>
      )}

      {!quizActive && !twoDimensional && (
      <button className="auto-rotate" type="button" onClick={() => onAutoRotate(!autoRotate)} aria-pressed={autoRotate}>
        <RotateCcw size={14} /> {t.viewer.autoRotate}
        <span className={`switch ${autoRotate ? "on" : ""}`}><i /></span>
      </button>
      )}

      {!twoDimensional && !quizActive && <div className="view-caption">
        <span>{t.viewer.caption}</span>
        <strong>{organ.scientificName}</strong>
        {organ.modelCredit && (
          <a className="view-credit" href={organ.modelCredit.url} target="_blank" rel="noreferrer">
            {organ.modelCredit.label}
          </a>
        )}
      </div>}
    </section>
  );
}
