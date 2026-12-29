import { DEFAULT_LOCALES, type LocaleCatalog, type LocaleDictionary } from './locales.ts';
import type { EventBus } from './types.ts';

const RTL_LOCALES = new Set(['ar', 'he', 'fa', 'ur']);

export type TextDirection = 'ltr' | 'rtl';

/** Initial locale, translation dictionaries, and EventBus options for `createI18n`. */
export interface CreateI18nOptions {
  locale?: string;
  dictionaries?: LocaleCatalog;
  eventBus?: EventBus | null;
}

/** Runtime localization service supporting interpolation, plurals, and RTL direction metadata. */
export interface I18nInstance {
  getLocale(): string;
  getSupportedLocales(): string[];
  getDirection(loc?: string): TextDirection;
  setLocale(nextLocale: string): { locale: string; dir: TextDirection };
  registerDictionary(loc: string, entries: LocaleDictionary): void;
  t(key: string, vars?: Record<string, string | number>): string;
  tPlural(baseKey: string, count: number, vars?: Record<string, string | number>): string;
}

export const createI18n = ({
  locale = 'en-US',
  dictionaries = DEFAULT_LOCALES,
  eventBus = null,
}: CreateI18nOptions = {}): I18nInstance => {
  let activeLocale = locale;
  const dicts: LocaleCatalog = { ...DEFAULT_LOCALES, ...dictionaries };

  const getDirection = (loc = activeLocale): TextDirection => {
    const lang = (String(loc || 'en').split('-')[0] ?? 'en').toLowerCase();
    return RTL_LOCALES.has(lang) ? 'rtl' : 'ltr';
  };

  const setLocale = (nextLocale: string): { locale: string; dir: TextDirection } => {
    activeLocale = nextLocale;
    const dir = getDirection(nextLocale);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = nextLocale;
      document.documentElement.dir = dir;
    }
    if (eventBus) {
      eventBus.emit('i18n:change', { locale: activeLocale, dir });
    }
    return { locale: activeLocale, dir };
  };

  const registerDictionary = (loc: string, entries: LocaleDictionary): void => {
    dicts[loc] = { ...(dicts[loc] ?? {}), ...entries };
  };

  const t = (key: string, vars: Record<string, string | number> = {}): string => {
    const langPrefix = activeLocale.split('-')[0] ?? 'en';
    const table = dicts[activeLocale] ?? dicts[langPrefix] ?? dicts['en-US'] ?? {};
    const template = table[key] ?? dicts['en-US']?.[key] ?? key;
    return String(template).replace(/\{\{(\w+)\}\}/g, (_, k: string) =>
      vars[k] !== undefined ? String(vars[k]) : `{{${k}}}`,
    );
  };

  const tPlural = (
    baseKey: string,
    count: number,
    vars: Record<string, string | number> = {},
  ): string => {
    const suffix = Number(count) === 1 ? 'one' : 'other';
    return t(`${baseKey}.${suffix}`, { count, ...vars });
  };

  return Object.freeze({
    getLocale: () => activeLocale,
    getSupportedLocales: () => Object.keys(dicts),
    getDirection,
    setLocale,
    registerDictionary,
    t,
    tPlural,
  });
};
