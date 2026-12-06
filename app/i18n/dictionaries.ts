import type { Dictionary, OrganContentDictionary, UiDictionary } from "./types";
import { fallbackLocale, isLocale, type LocaleCode } from "./config";

/** Explicit maps keep each locale in its own chunk while staying statically
 *  analysable by both build pipelines (next build and vinext/Vite). */
const uiLoaders: Record<LocaleCode, () => Promise<UiDictionary>> = {
  en: () => import("./ui/en").then((m) => m.ui),
  zh: () => import("./ui/zh").then((m) => m.ui),
};

const organLoaders: Record<LocaleCode, () => Promise<OrganContentDictionary>> = {
  en: () => import("./organs/en").then((m) => m.organs),
  zh: () => import("./organs/zh").then((m) => m.organs),
};

export async function getDictionary(locale: string): Promise<Dictionary> {
  const code = isLocale(locale) ? locale : fallbackLocale;
  const ui = await uiLoaders[code]();
  const organs = await organLoaders[code]();
  return { ui, organs };
}
