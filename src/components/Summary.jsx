import React from 'react';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** Three headline numbers for the current design. */
export default function Summary({ model }) {
  const { t, locale } = useI18n();
  const d = model.dimensionsCm;
  const num = (x) => x.toLocaleString(locale, { maximumFractionDigits: 1 });
  const stats = [
    [t.statPieces, model.totalPieces],
    [t.statBaseplates, model.baseplateCount],
    [t.statSize, `${num(d.w)} × ${num(d.d)} cm`],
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
