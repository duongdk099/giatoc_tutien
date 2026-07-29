import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { t, type Locale } from "../../../packages/i18n/src/index.js";

export type { Locale } from "../../../packages/i18n/src/index.js";
export const LOCALE_STORAGE_KEY = "pham-gia-ky-locale";
interface LocaleContextValue { locale: Locale; setLocale: (locale: Locale) => void; t: (key: Parameters<typeof t>[1], values?: Record<string, string | number>) => string; }
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    return saved === "en" || saved === "fr" ? saved : "vi";
  });
  const setLocale = (next: Locale) => { localStorage.setItem(LOCALE_STORAGE_KEY, next); setLocaleState(next); };
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const value = useMemo(() => ({ locale, setLocale, t: (key: Parameters<typeof t>[1], values?: Record<string, string | number>) => t(locale, key, values) }), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export function useLocale(): LocaleContextValue { const context = useContext(LocaleContext); if (!context) throw new Error("useLocale must be used inside LocaleProvider."); return context; }
