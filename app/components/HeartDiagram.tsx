import type { Hotspot, Organ } from "../i18n/merge";
import { OrganArt } from "./OrganArt";

export type MarkedAnswer = { pickedId: string; targetId: string };

export function HeartDiagram({ organ, title, selected, quiz = false, answer, onPick }: {
  organ: Organ;
  title: string;
  selected?: string;
  quiz?: boolean;
  answer?: MarkedAnswer | null;
  onPick: (spot: Hotspot) => void;
}) {
  const spots = organ.hotspots.filter((spot) => spot.diagram !== undefined);
  return (
    <figure className="heart-diagram">
      <figcaption>{title}</figcaption>
      <div className="heart-diagram-image">
        <OrganArt organ={organ} asset="section" alt="" />
        {spots.map((spot, index) => {
          const [x, y] = spot.diagram!;
          const result = spot.id === answer?.targetId ? "correct" : spot.id === answer?.pickedId ? "incorrect" : undefined;
          return (
            <button
              key={spot.id}
              type="button"
              className="diagram-marker"
              aria-label={quiz ? String(index + 1) : spot.label}
              aria-pressed={quiz ? undefined : selected === spot.id}
              disabled={Boolean(answer)}
              data-result={result}
              style={{ left: `${x}%`, top: `${y}%`, "--marker-color": spot.color } as React.CSSProperties}
              onClick={() => onPick(spot)}
            >{index + 1}</button>
          );
        })}
      </div>
    </figure>
  );
}
