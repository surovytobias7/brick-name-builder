import React from 'react';
import ToggleGroup from './ToggleGroup.jsx';
import { BASEPLATES, SIZES } from '../lib/layout.js';
import { isSupported } from '../lib/font.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

export default function Controls({ name, onName, view, onView, size, onSize, baseplate, onBaseplate }) {
  const { t } = useI18n();
  const unsupported = [...new Set([...name].filter((c) => c !== ' ' && !isSupported(c)))];

  return (
    <div className="lego-controls">
      <div className="lego-input">
        <label htmlFor="name-input">{t.enterName}</label>
        <input
          id="name-input"
          type="text"
          maxLength={20}
          autoComplete="off"
          spellCheck={false}
          placeholder={t.placeholder}
          value={name}
          onChange={(e) => onName(e.target.value.toUpperCase().slice(0, 20))}
        />
        <p className="input-help">{t.maxChars}</p>
        {unsupported.length > 0 && (
          <p className="input-help input-help--warn" role="status">
            {t.unsupported(unsupported.join(' '))}
          </p>
        )}
      </div>
      <div className="size-selectors-row">
        <ToggleGroup
          id="view-label"
          label={t.viewLabel}
          value={view}
          onChange={onView}
          options={[
            { value: 'flat', label: '2D', title: t.flatTitle },
            { value: 'volume', label: '3D', title: t.volumeTitle },
          ]}
        />
        <ToggleGroup
          id="size-label"
          label={t.sizeLabel}
          value={size}
          onChange={onSize}
          options={SIZES.map((s) => ({ value: s, label: s.toUpperCase(), title: t.sizeTitles[s] }))}
        />
        <div className="size-selector">
          <label htmlFor="baseplate-select">{t.baseplateLabel}</label>
          <select id="baseplate-select" className="size-select" value={baseplate} onChange={(e) => onBaseplate(e.target.value)}>
            {Object.keys(BASEPLATES).map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
