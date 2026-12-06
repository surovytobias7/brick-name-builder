import React from 'react';
import ToggleGroup from './ToggleGroup.jsx';
import { COLORS } from '../lib/layout.js';
import { BRICK_COLORS, STYLES } from '../lib/colors.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** "Brick colours" card: either a design (style + palette) or the user's own bricks. */
export default function ColorControls({ mode, onMode, style, onStyle, palette, onPalette, onShuffle }) {
  const { t } = useI18n();

  const toggle = (c) => {
    if (palette.includes(c)) {
      if (palette.length > 1) onPalette(palette.filter((x) => x !== c));
    } else onPalette(BRICK_COLORS.filter((x) => x === c || palette.includes(x)));
  };

  return (
    <div className="card controls color-controls">
      <h2 className="card__title">{t.colorsTitle}</h2>
      <ToggleGroup
        id="color-mode-label"
        label={t.colorModeLabel}
        value={mode}
        onChange={onMode}
        options={['design', 'stock'].map((m) => ({ value: m, label: t.colorModes[m], title: t.colorModeTitles[m] }))}
      />
      {mode === 'design' ? (
        <>
          <ToggleGroup
            id="style-label"
            label={t.styleLabel}
            value={style}
            onChange={onStyle}
            options={STYLES.map((s) => ({ value: s, label: t.styles[s], title: t.styleTitles[s] }))}
          />
          <p className="field__help">{t.styleTitles[style]}</p>
          {style === 'random' && (
            <button type="button" className="button button--soft shuffle-button" onClick={onShuffle}>
              {t.shuffle}
            </button>
          )}
          <div className="field">
            <span className="field__label" id="palette-label">
              {t.paletteLabel}
            </span>
            <div className="palette" role="group" aria-labelledby="palette-label">
              {BRICK_COLORS.map((c) => {
                const on = palette.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    className={`swatch-button${on ? ' is-on' : ''}`}
                    style={{ '--swatch': COLORS[c] }}
                    aria-pressed={on}
                    aria-label={t.colorName(c)}
                    title={t.colorName(c)}
                    onClick={() => toggle(c)}
                  />
                );
              })}
            </div>
            <p className="field__help">{t.paletteHint}</p>
          </div>
        </>
      ) : (
        <p className="field__help">{t.stockModeHint}</p>
      )}
    </div>
  );
}
