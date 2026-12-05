import React, { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { useCustomText, LIMITS } from '../lib/customText.js';

/** "Build it" card: optional custom booklet text plus the PDF instructions download. */
export default function BuildBox({ model }) {
  const { t } = useI18n();
  const [status, setStatus] = useState('idle');
  const { custom, update, clear } = useCustomText();
  const hasCustom = Boolean(custom.dedication.trim() || custom.note.trim());

  const download = async () => {
    if (!model.fits) {
      setStatus('need-fit');
      return;
    }
    if (!model.hasPieces) {
      setStatus('need-name');
      return;
    }
    setStatus('busy');
    try {
      const { buildInstructionsPdf } = await import('../lib/instructionsPdf.js');
      const doc = await buildInstructionsPdf(model, t, { dedication: custom.dedication.trim(), note: custom.note.trim() });
      doc.save(t.fileName(model.name.trim()));
      setStatus('idle');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  return (
    <div className="card build-card">
      <h2 className="card__title">{t.buildTitle}</h2>
      <p className="build-card__hint">{t.buildHint}</p>

      <details className="customize" open={hasCustom || undefined}>
        <summary className="customize__summary">
          {t.customizeTitle}
          {hasCustom && <span className="customize__badge">{t.customActive}</span>}
        </summary>
        <div className="customize__body">
          <div className="field">
            <label className="field__label" htmlFor="custom-dedication">
              {t.dedicationLabel}
            </label>
            <input
              id="custom-dedication"
              className="text-field"
              type="text"
              maxLength={LIMITS.dedication}
              placeholder={t.dedicationPlaceholder}
              value={custom.dedication}
              onChange={(e) => update('dedication', e.target.value)}
            />
            <span className="customize__count">
              {custom.dedication.length}/{LIMITS.dedication}
            </span>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="custom-note">
              {t.noteLabel}
            </label>
            <textarea
              id="custom-note"
              className="text-field text-field--area"
              rows={4}
              maxLength={LIMITS.note}
              placeholder={t.notePlaceholder}
              value={custom.note}
              onChange={(e) => update('note', e.target.value)}
            />
            <span className="customize__count">
              {custom.note.length}/{LIMITS.note}
            </span>
          </div>
          <div className="customize__footer">
            <span>{t.customSaved}</span>
            {hasCustom && (
              <button type="button" className="customize__clear" onClick={clear}>
                {t.customClear}
              </button>
            )}
          </div>
        </div>
      </details>

      <button type="button" className="button button--primary pdf-button" onClick={download} disabled={status === 'busy' || !model.fits}>
        {status === 'busy' ? t.instructionsGenerating : t.instructionsCta}
      </button>
      <p className="build-card__status" role="status" aria-live="polite">
        {status === 'error'
          ? t.instructionsError
          : status === 'need-name'
            ? t.instructionsNeedName
            : status === 'need-fit' || !model.fits
              ? t.needFit
              : ''}
      </p>
    </div>
  );
}
