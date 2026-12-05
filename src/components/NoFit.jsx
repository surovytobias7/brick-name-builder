import React from 'react';
import { suggestFixes } from '../lib/layout.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { plateLabel } from './Controls.jsx';

/** Shown instead of the preview when the name does not fit the chosen baseplate. */
export default function NoFit({ model, size, onFix }) {
  const { t } = useI18n();
  const fixes = suggestFixes(model.name, { view: model.view, size, baseplate: model.baseplate });
  return (
    <div className="no-fit" role="alert">
      <div className="no-fit__icon" aria-hidden="true">
        <svg viewBox="0 0 48 48">
          <rect x="4" y="22" width="40" height="16" rx="3" fill="#dcdee6" />
          <rect x="22" y="10" width="24" height="12" rx="3" fill="#ff8a3d" transform="rotate(12 34 16)" />
          <path d="M24 30h0" stroke="#17142c" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="no-fit__title">{t.noFitTitle}</h3>
      <p className="no-fit__body">
        {t.noFitBody(model.need.w, model.size.toUpperCase(), plateLabel(model.baseplate))}
        {model.view === 'volume' && (
          <>
            <br />
            <small>{t.noFitHint3d}</small>
          </>
        )}
      </p>
      {fixes.size || fixes.baseplate ? (
        <>
          <p className="no-fit__try">{t.noFitTry}</p>
          <div className="no-fit__actions">
            {fixes.size && (
              <button type="button" className="button button--soft" onClick={() => onFix({ size: fixes.size })}>
                {t.useSize(fixes.size.toUpperCase())}
              </button>
            )}
            {fixes.baseplate && (
              <button type="button" className="button button--soft" onClick={() => onFix({ baseplate: fixes.baseplate })}>
                {t.usePlate(plateLabel(fixes.baseplate))}
              </button>
            )}
          </div>
        </>
      ) : (
        <p className="no-fit__try">{t.noFitNone}</p>
      )}
    </div>
  );
}
