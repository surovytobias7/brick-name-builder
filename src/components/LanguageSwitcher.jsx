import React from 'react';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { LANG_KEY, HOME_PAGES } from '../i18n/strings.js';

const LANGS = [
  ['en', 'EN', 'english'],
  ['es', 'ES', 'spanish'],
  ['sk', 'SK', 'slovak'],
];

/** Switches the UI language and moves to the home page whose static copy matches it. */
export default function LanguageSwitcher() {
  const { locale, t, setLocale } = useI18n();

  const choose = (next) => {
    if (next === locale) return;
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore */
    }
    const dir = window.location.pathname.replace(/[^/]*$/, '');
    const current = window.location.pathname.slice(dir.length);
    const q = new URLSearchParams(window.location.search);
    q.delete('lang');
    const qs = q.toString() ? `?${q}` : '';
    const target = HOME_PAGES[next];
    // Same document (e.g. a Slovak visitor on the English page): just swap the UI strings.
    if (target === current || (target === '' && current === 'index.html')) setLocale(next);
    else window.location.assign(`${dir}${target}${qs}`);
  };

  return (
    <nav className="language-switcher" aria-label={t.languageLabel}>
      <ul>
        {LANGS.map(([code, label, key]) => (
          <li key={code}>
            <button
              type="button"
              className={locale === code ? 'active' : ''}
              aria-pressed={locale === code}
              aria-label={t[key]}
              lang={code}
              onClick={() => choose(code)}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
