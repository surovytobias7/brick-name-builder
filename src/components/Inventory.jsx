import React from 'react';
import { COLORS } from '../lib/layout.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** Piece list as a grid of tiles, each with a colour swatch. */
export default function Inventory({ model }) {
  const { t } = useI18n();
  return (
    <div className="card inventory" aria-label={t.totalPieces(model.totalPieces)}>
      <h2 className="card__title">{t.piecesNeeded}</h2>
      <ul className="inventory__grid">
        {model.inventory.map((item) => (
          <li className="inventory-item" key={item.key}>
            <span className="inventory-item__swatch" style={{ '--swatch': COLORS[item.color] ?? '#b9bcc6' }} aria-hidden="true" />
            <span className="inventory-item__count">{item.count}×</span>
            <span className="inventory-item__label">{t.pieceLabel(item)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
