import { enLabels, type LabelDict } from "./i18n/en";
import type { SiteLocale } from "./i18n-prefix-seo";

const extendedLoaders: Partial<Record<SiteLocale, () => Promise<{ default: LabelDict }>>> = {
  zh: () => import("./i18n/zh").then((m) => ({ default: m.zhLabels })),
  "zh-tw": () => import("./i18n/locales/zh-tw"),
  ja: () => import("./i18n/locales/ja"),
  ko: () => import("./i18n/locales/ko"),
  es: () => import("./i18n/locales/es"),
  fr: () => import("./i18n/locales/fr"),
  de: () => import("./i18n/locales/de"),
  pt: () => import("./i18n/locales/pt"),
  it: () => import("./i18n/locales/it"),
  nl: () => import("./i18n/locales/nl"),
  pl: () => import("./i18n/locales/pl"),
  ru: () => import("./i18n/locales/ru"),
  tr: () => import("./i18n/locales/tr"),
  vi: () => import("./i18n/locales/vi"),
  id: () => import("./i18n/locales/id"),
};

const loaded = new Map<SiteLocale, LabelDict>([["en", enLabels]]);

export async function preloadLocale(locale: SiteLocale): Promise<LabelDict> {
  const cached = loaded.get(locale);
  if (cached) return cached;
  const loader = extendedLoaders[locale];
  if (!loader) return enLabels;
  const mod = await loader();
  loaded.set(locale, mod.default);
  return mod.default;
}

export function registerLocaleDict(locale: SiteLocale, dict: LabelDict) {
  loaded.set(locale, dict);
}

export function labels(locale: SiteLocale): LabelDict {
  return loaded.get(locale) ?? enLabels;
}

export function categoryLabel(category: string, locale: SiteLocale): string {
  const t = labels(locale);
  switch (category) {
    case "Multi-channel suite": return t.catMulti;
    case "Agency inbox & approval": return t.catAgency;
    case "Enterprise suite": return t.catEnterprise;
    case "Brand matrix": return t.catBrand;
    case "Per-channel scheduler": return t.catPerChannel;
    case "Visual planner": return t.catVisual;
    case "Evergreen & RSS queue": return t.catEvergreen;
    case "Listening & analytics": return t.catListening;
    case "Creator & thread studio": return t.catCreator;
    case "AI social studio": return t.catAi;
    case "Content calendar": return t.catCalendar;
    case "Scheduling API": return t.catApi;
    case "Open source": return t.catOss;
    default: return category;
  }
}
