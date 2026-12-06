type NetworkInformation = {
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

type NavigatorWithConnection = Navigator & { connection?: NetworkInformation };

function getConnection(): NetworkInformation | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as NavigatorWithConnection).connection;
}

export function prefersIllustratedView(): boolean {
  return getConnection()?.saveData === true;
}

export function subscribeToViewPreference(notify: () => void): () => void {
  const connection = getConnection();
  connection?.addEventListener?.("change", notify);
  return () => connection?.removeEventListener?.("change", notify);
}

export type ViewMode = "illustration" | "model";
