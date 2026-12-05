import React, { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** "Build it" card with the PDF instructions download. */
export default function BuildBox({ model }) {
  const { t } = useI18n();
  const [status, setStatus] = useState('idle');

  const download = async () => {
    if (!model.hasPieces) {
      setStatus('need-name');
      return;
    }
    setStatus('busy');
    try {
      const { buildInstructionsPdf } = await import('../lib/instructionsPdf.js');
      const doc = await buildInstructionsPdf(model, t);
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
      <button type="button" className="button button--primary pdf-button" onClick={download} disabled={status === 'busy'}>
        {status === 'busy' ? t.instructionsGenerating : t.instructionsCta}
      </button>
      <p className="build-card__status" role="status" aria-live="polite">
        {status === 'error' ? t.instructionsError : status === 'need-name' ? t.instructionsNeedName : ''}
      </p>
    </div>
  );
}
