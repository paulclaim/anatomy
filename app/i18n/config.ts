export type ScriptGroup = "latin" | "sc";
export type LocaleCode = "en" | "zh";

export type LocaleConfig = {
  code: LocaleCode;
  /** Endonym — what speakers call the language, shown in the switcher. */
  nativeName: string;
  englishName: string;
  country: string;
  dir: "ltr" | "rtl";
  script: ScriptGroup;
  /** BCP-47 tag for Intl formatting and og:locale. */
  intl: string;
};

export const defaultLocale = "zh";
export const fallbackLocale = "en";

export const locales = [
  { code: "en", nativeName: "English", englishName: "English", country: "United States", dir: "ltr", script: "latin", intl: "en_US" },
  { code: "zh", nativeName: "简体中文", englishName: "Chinese", country: "China", dir: "ltr", script: "sc", intl: "zh_CN" },
] as const satisfies readonly LocaleConfig[];

export const localeCodes = locales.map((locale) => locale.code);

export function getLocale(code: string): LocaleConfig {
  return locales.find((locale) => locale.code === code) ?? locales[0];
}

export function isLocale(code: string): code is LocaleCode {
  return localeCodes.some((locale) => locale === code);
}
