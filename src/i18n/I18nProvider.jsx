import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { STRINGS, LANG_KEY, detectLocale } from './strings.js';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState(detectLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem(LANG_KEY, locale);
    } catch {
      /* ignore */
    }
    const t = STRINGS[locale];
    const root = document.getElementById('root');
    root?.setAttribute('aria-label', t.rootLabel);
    const skip = document.querySelector('.skip-link');
    if (skip) skip.textContent = t.skipToGenerator;
  }, [locale]);

  const value = useMemo(() => ({ locale, t: STRINGS[locale], setLocale: setLocaleState }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
