import { organIds, type OrganId } from "./anatomy-data";

export const notesStorageKey = "anatomy-organ-notes-v1";
export const noteLimit = 10000;
export type Notes = Partial<Record<OrganId, string>>;

export function readNotes(raw: string | null): Notes {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(organIds.flatMap((id) => {
      const note = value[id];
      return typeof note === "string" && note.trim() && note.length <= noteLimit ? [[id, note]] : [];
    }));
  } catch { return {}; }
}
