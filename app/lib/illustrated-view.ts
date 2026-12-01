const touchOnly = "(hover: none) and (pointer: coarse)";

export function prefersIllustratedView() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia(touchOnly).matches || connection?.saveData === true;
}

export function subscribeToViewPreference(notify: () => void) {
  const media = window.matchMedia(touchOnly);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export type ViewMode = "illustration" | "model";
