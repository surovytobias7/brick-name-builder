import React from 'react';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** Two stacked bricks: the app's own logo mark. */
function LogoMark() {
  return (
    <svg className="topbar__logo" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="4" y="22" width="32" height="14" rx="3" fill="#ff8a3d" />
      <rect x="9" y="18" width="7" height="5" rx="1.5" fill="#ff8a3d" />
      <rect x="24" y="18" width="7" height="5" rx="1.5" fill="#ff8a3d" />
      <rect x="10" y="8" width="24" height="12" rx="3" fill="#8b7bff" />
      <rect x="14" y="4" width="6" height="5" rx="1.5" fill="#8b7bff" />
      <rect x="24" y="4" width="6" height="5" rx="1.5" fill="#8b7bff" />
    </svg>
  );
}

export default function Header() {
  const { t } = useI18n();
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <div className="topbar__brand">
          <LogoMark />
          <div>
            <p className="topbar__name">{t.brand}</p>
            <p className="topbar__tagline">{t.headerTagline}</p>
          </div>
        </div>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
