import React from 'react';
import BuildBox from './BuildBox.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** Card with the "build it" actions and the per-size, per-colour piece list. */
export default function Inventory({ model }) {
  const { t } = useI18n();
  return (
    <div className="brick-inventory" aria-label={t.totalPieces(model.totalPieces)}>
      <BuildBox model={model} />
      <h3>{t.piecesNeeded}</h3>
      {model.inventory.map((item) => (
        <div className="inventory-item" key={item.key}>
          <span className="piece-count">{item.count}x</span>
          <span className="piece-description">{t.pieceLabel(item)}</span>
        </div>
      ))}
    </div>
  );
}
