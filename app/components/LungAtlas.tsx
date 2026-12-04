"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, ZoomIn } from "lucide-react";
import { getLungAtlasCopy } from "../i18n/lung-atlas";
import { lungAtlasDiagrams, lungAtlasLayers, type LungAtlasLayer, type LungAtlasStructure } from "../lib/lung-atlas";
import { LearningPage } from "./LearningPages";

const [, ...deeperLayers] = lungAtlasLayers;

export function LungAtlas({ layer, locale, backLabel, onLayer, onBack }: {
  layer: LungAtlasLayer;
  locale: string;
  backLabel?: string;
  onLayer: (layer: LungAtlasLayer) => void;
  onBack: () => void;
}) {
  const copy = getLungAtlasCopy(locale);
  const diagram = lungAtlasDiagrams[layer];
  const [selected, setSelected] = useState<LungAtlasStructure>(diagram.markers[0].id);
  const heading = useRef<HTMLHeadingElement>(null);
  const [name, description] = copy.notes[selected];
  const next = deeperLayers.at(lungAtlasLayers.indexOf(layer));

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <LearningPage title={copy.title} headingLang={copy.lang} className="lung-atlas">
      <div lang={copy.lang} dir="ltr">
        <div className="lung-atlas-navigation">
          <div className="study-actions">
            <button type="button" onClick={onBack}><ArrowLeft size={16} aria-hidden />{backLabel ?? copy.back}</button>
          </div>
          <nav aria-label={copy.levels}>
            <ol className="lung-atlas-levels">
              {lungAtlasLayers.map((id, index) => (
                <li key={id}>
                  {index > 0 && <ChevronRight size={14} aria-hidden />}
                  <button type="button" aria-current={id === layer ? "step" : undefined} onClick={() => onLayer(id)}>
                    {copy.layers[id].title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        <div className="lung-atlas-layout">
          <figure className="lung-atlas-figure">
            <figcaption>
              <h2 ref={heading} tabIndex={-1}>{copy.layers[layer].title}</h2>
              <p>{copy.hint}</p>
            </figcaption>
            <div className="lung-atlas-plate">
              <Image unoptimized fill loading="eager" style={{ objectFit: "contain" }}
                src={`/anatomy/lungs/${diagram.image}`} alt={copy.layers[layer].alt} />
              {diagram.markers.map(({ id, point: [x, y] }, index) => (
                <button key={id} type="button" className="body-marker lung-atlas-marker"
                  style={{ left: `${x}%`, top: `${y}%` }} aria-label={copy.notes[id][0]}
                  aria-pressed={selected === id} onClick={() => setSelected(id)}>
                  <span>{index + 1}</span>
                </button>
              ))}
            </div>
          </figure>
          <div className="lung-atlas-inspector">
            <div className="lung-atlas-note" role="status" aria-atomic="true">
              <h3>{name}</h3>
              <p>{description}</p>
            </div>
            <ol className="lung-atlas-index" aria-label={copy.structures}>
              {diagram.markers.map(({ id }, index) => (
                <li key={id}>
                  <button type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>
                    <span aria-hidden="true">{index + 1}</span>{copy.notes[id][0]}
                  </button>
                </li>
              ))}
            </ol>
            {next && <div className="study-actions">
              <button type="button" className="study-primary" onClick={() => onLayer(next)}>
                <ZoomIn size={17} aria-hidden />{copy.zoom[next]}
              </button>
            </div>}
          </div>
        </div>
        <footer className="lung-atlas-sources">
          <a href="https://www.nhlbi.nih.gov/health/lungs/respiratory-system">{copy.source}</a>
          {"credit" in diagram && <a href={diagram.credit}>{copy.artCredit}</a>}
        </footer>
      </div>
    </LearningPage>
  );
}
