import React from 'react';
import ToggleGroup from './ToggleGroup.jsx';
import { BASEPLATES, SIZES } from '../lib/layout.js';
import { isSupported } from '../lib/font.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

export default function Controls({ name, onName, view, onView, size, onSize, baseplate, onBaseplate }) {
  const { t } = useI18n();
  const unsupported = [...new Set([...name].filter((c) => c !== ' ' && !isSupported(c)))];

  return (
    <div className="card controls">
      <h2 className="card__title">{t.controlsTitle}</h2>
      <div className="field">
        <label className="field__label" htmlFor="name-input">
          {t.enterName}
        </label>
        <div className="name-input">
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
          <span className="name-input__count" aria-hidden="true">
            {name.length}/20
          </span>
        </div>
        <p className="field__help">{t.maxChars}</p>
        {unsupported.length > 0 && (
          <p className="field__help field__help--warn" role="status">
            {t.unsupported(unsupported.join(' '))}
          </p>
        )}
      </div>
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
      <div className="field">
        <label className="field__label" htmlFor="baseplate-select">
          {t.baseplateLabel}
        </label>
        <select id="baseplate-select" className="select" value={baseplate} onChange={(e) => onBaseplate(e.target.value)}>
          {Object.keys(BASEPLATES).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
