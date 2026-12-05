import React from 'react';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

export default function Header() {
  const { t } = useI18n();
  return (
    <header className="header">
      <LanguageSwitcher />
      <p className="header-brand">{t.brand}</p>
      <p className="header-tagline">{t.headerTagline}</p>
    </header>
  );
}
