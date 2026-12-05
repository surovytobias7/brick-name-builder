import React from 'react';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { plateLabel } from './Controls.jsx';

/** Three headline numbers for the current design. */
export default function Summary({ model, size }) {
  const { t } = useI18n();
  const stats = [
    [t.statPieces, model.fits ? model.totalPieces : '—'],
    [t.statBaseplate, plateLabel(model.baseplate)],
    [t.statLetterSize, model.fits ? `${model.size.toUpperCase()}${size === 'auto' ? ` · ${t.statAuto}` : ''}` : '—'],
  ];
  return (
    <dl className="summary">
      {stats.map(([label, value]) => (
        <div className="summary__item" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
