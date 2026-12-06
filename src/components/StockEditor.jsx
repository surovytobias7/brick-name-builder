import React from 'react';
import { COLORS } from '../lib/layout.js';
import { BRICK_COLORS, pieceTypes } from '../lib/colors.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** "My bricks": for every piece type the name needs, how many of each colour the user owns. */
export default function StockEditor({ model, stockApi }) {
  const { t } = useI18n();
  const { stock, setCount, remove, clear } = stockApi;
  const types = pieceTypes(model);
  const missing = model.byColor.any ?? 0;

  return (
    <div className="card stock">
      <h2 className="card__title">{t.stockTitle}</h2>
      <p className="field__help stock__intro">{t.stockIntro}</p>
      <ul className="stock__list">
        {types.map((type) => {
          const counts = stock[type.key] ?? {};
          const have = Object.values(counts).reduce((a, b) => a + b, 0);
          const short = Math.max(0, type.count - have);
          const unused = BRICK_COLORS.filter((c) => !(c in counts));
          return (
            <li className="stock-row" key={type.key}>
              <div className="stock-row__head">
                <span className="stock-row__type">{t.stockType(type)}</span>
                <span className="stock-row__need">{t.stockNeed(type.count)}</span>
                <span className={`stock-row__status${short ? ' is-short' : ' is-ok'}`}>{short ? t.stockMissing(short) : t.stockEnough}</span>
              </div>
              {Object.keys(counts).length > 0 && (
                <ul className="stock-row__colors">
                  {BRICK_COLORS.filter((c) => c in counts).map((c) => (
                    <li className="stock-chip" key={c}>
                      <span className="inventory-item__swatch" style={{ '--swatch': COLORS[c] }} aria-hidden="true" />
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={999}
                        placeholder="0"
                        value={counts[c] || ''}
                        aria-label={`${t.stockType(type)}: ${t.stockCount(c)}`}
                        title={t.colorName(c)}
                        onChange={(e) => setCount(type.key, c, e.target.value)}
                      />
                      <button type="button" className="stock-chip__remove" aria-label={t.stockRemove(c)} title={t.stockRemove(c)} onClick={() => remove(type.key, c)}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="stock-row__add">
                <span className="stock-row__add-label">{t.stockAdd}</span>
                <div className="palette palette--small">
                  {unused.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="swatch-button"
                      style={{ '--swatch': COLORS[c] }}
                      aria-label={`${t.stockType(type)}: ${t.colorName(c)}`}
                      title={t.colorName(c)}
                      // A new colour starts with the bricks still missing, so one click can cover the rest.
                      onClick={() => setCount(type.key, c, Math.max(1, short))}
                    />
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className={`stock__summary${missing ? ' is-short' : ' is-ok'}`} role="status">
        {missing ? t.stockMissingNote(missing) : t.stockAllSet}
      </p>
      {Object.keys(stock).length > 0 && (
        <button type="button" className="button button--soft stock__clear" onClick={clear}>
          {t.stockClear}
        </button>
      )}
    </div>
  );
}
