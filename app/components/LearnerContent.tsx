"use client";

import { useState } from "react";
import { ArrowRight, Bookmark } from "lucide-react";
import type { InteractionCopy } from "../i18n/interactions";
import type { Organ } from "../i18n/merge";
import { format } from "../i18n/types";
import type { OrganId } from "../lib/anatomy-data";
import { learnerNameLimit } from "../lib/learner";
import { OrganArt } from "./OrganArt";
import { StudyBackupControls } from "./StudyBackupControls";

export function ProfileContent({
  copy, locale, name, completed, total, pathwaysLabel, pathwaysCompleted, pathwaysTotal, mapLabel, mapScore, favorites, favoritesLabel, storageError, onSave, onFavorites, onRestore,
}: {
  copy: InteractionCopy;
  locale: string;
  name: string;
  completed: number;
  total: number;
  pathwaysLabel: string;
  pathwaysCompleted: number;
  pathwaysTotal: number;
  mapLabel: string;
  mapScore: string;
  favorites: number;
  favoritesLabel: string;
  storageError: string;
  onSave: (name: string) => boolean;
  onFavorites: () => void;
  onRestore: (changed: readonly string[]) => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="profile-content">
      <dl className="profile-stats">
        <div><dt>{copy.completed}</dt><dd>{completed} / {total}</dd></div>
        <div><dt>{pathwaysLabel}</dt><dd>{pathwaysCompleted} / {pathwaysTotal}</dd></div>
        <div><dt>{mapLabel}</dt><dd>{mapScore}</dd></div>
        <div><dt>{favoritesLabel}</dt><dd>{favorites}</dd></div>
      </dl>
      <form onSubmit={(event) => {
        event.preventDefault();
        const name = new FormData(event.currentTarget).get("name");
        if (typeof name === "string") setFailed(!onSave(name));
      }}>
        <label>{copy.displayName}<input key={name} name="name" defaultValue={name} maxLength={learnerNameLimit} /></label>
        <button type="submit" className="study-primary">{copy.saveProfile}</button>
        {failed && <p role="status">{storageError}</p>}
      </form>
      <button className="profile-favorites" type="button" onClick={onFavorites}>
        <Bookmark size={16} aria-hidden /> {favoritesLabel} <ArrowRight size={16} aria-hidden />
      </button>
      <StudyBackupControls locale={locale} onRestore={onRestore} />
    </div>
  );
}

export function FavoritesContent({ organs, copy, onExplore, onRemove }: {
  organs: Organ[];
  copy: InteractionCopy;
  onExplore: (id: OrganId) => void;
  onRemove: (id: OrganId) => void;
}) {
  if (!organs.length) return <p className="favorites-empty" role="status">{copy.emptyFavorites}</p>;
  return (
    <ul className="favorites-list">
      {organs.map((organ) => (
        <li key={organ.id}>
          <button type="button" className="favorite-organ-link" onClick={() => onExplore(organ.id)}>
            <OrganArt organ={organ} asset="thumb" alt="" size={44} />
            <span>{organ.name}<small>{organ.system}</small></span>
            <ArrowRight size={16} aria-hidden />
          </button>
          <button type="button" className="favorite-control" aria-label={format(copy.removeFavorite,{organ:organ.name})}
            onClick={(event) => {
              const dialog = event.currentTarget.closest("dialog");
              onRemove(organ.id);
              window.requestAnimationFrame(() =>
                (dialog?.querySelector<HTMLButtonElement>(".favorite-control") ??
                  dialog?.querySelector<HTMLButtonElement>(".modal-close"))?.focus());
            }}><Bookmark size={18} fill="currentColor" aria-hidden /></button>
        </li>
      ))}
    </ul>
  );
}
