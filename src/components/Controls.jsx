import React from 'react';
import ToggleGroup from './ToggleGroup.jsx';
import { BASEPLATES, SIZES, PLATE_MIN, PLATE_MAX } from '../lib/layout.js';
import { isSupported } from '../lib/font.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** "16x32" → "16 × 32", the way baseplates are named (depth × width). */
export const plateLabel = (key) => key.replace('x', ' × ');

export default function Controls({
  name,
  onName,
  view,
  onView,
  size,
  resolvedSize,
  onSize,
  plateChoice,
  onPlateChoice,
  customPlate,
  onCustomPlate,
}) {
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
      <div className="field">
        <label className="field__label" htmlFor="baseplate-select">
          {t.baseplateLabel}
        </label>
        <select id="baseplate-select" className="select" value={plateChoice} onChange={(e) => onPlateChoice(e.target.value)}>
          {Object.keys(BASEPLATES).map((k) => (
            <option key={k} value={k}>
              {plateLabel(k)}
            </option>
          ))}
          <option value="custom">{t.customPlate}</option>
        </select>
        {plateChoice === 'custom' && (
          <div className="plate-custom">
            <label>
              <span>{t.plateWidth}</span>
              <input
                type="number"
                inputMode="numeric"
                min={PLATE_MIN}
                max={PLATE_MAX}
                value={customPlate.w}
                onChange={(e) => onCustomPlate({ ...customPlate, w: e.target.value })}
              />
            </label>
            <span className="plate-custom__x" aria-hidden="true">
              ×
            </span>
            <label>
              <span>{t.plateDepth}</span>
              <input
                type="number"
                inputMode="numeric"
                min={PLATE_MIN}
                max={PLATE_MAX}
                value={customPlate.h}
                onChange={(e) => onCustomPlate({ ...customPlate, h: e.target.value })}
              />
            </label>
            <p className="field__help plate-custom__range">{t.plateRange(PLATE_MIN, PLATE_MAX)}</p>
          </div>
        )}
      </div>
      <ToggleGroup
        id="size-label"
        label={t.sizeLabel}
        value={size}
        onChange={onSize}
        options={[
          // The size Auto picked is shown in the summary chip and the button tooltip.
          { value: 'auto', label: t.sizeAuto, title: resolvedSize ? `${t.sizeAutoTitle}: ${resolvedSize.toUpperCase()}` : t.sizeAutoTitle },
          ...SIZES.map((s) => ({ value: s, label: s.toUpperCase(), title: t.sizeTitles[s] })),
        ]}
      />
    </div>
  );
}
