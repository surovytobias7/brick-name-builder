import React, { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider.jsx';

const SHOP_URL = {
  en: 'https://www.amazon.com/s?k=classic+building+bricks+box',
  es: 'https://www.amazon.es/s?k=caja+ladrillos+construccion+clasicos',
  sk: 'https://www.amazon.de/s?k=bausteine+box+classic',
};

/** "Build it in real life" box: shop link plus the PDF instructions download. */
export default function BuildBox({ model }) {
  const { t, locale } = useI18n();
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
    <div className="affiliate-build-box">
      <div className="affiliate-build-content">
        <h4>{t.buildTitle}</h4>
        <div className="affiliate-build-actions">
          <a className="affiliate-button affiliate-button--primary" href={SHOP_URL[locale]} target="_blank" rel="noopener noreferrer sponsored">
            {t.amazonCta}
          </a>
          <button type="button" className="affiliate-button affiliate-button--secondary" onClick={download} disabled={status === 'busy'}>
            {status === 'busy' ? t.instructionsGenerating : t.instructionsCta}
          </button>
          <p className="affiliate-build-status" role="status" aria-live="polite">
            {status === 'error' ? t.instructionsError : status === 'need-name' ? t.instructionsNeedName : ''}
          </p>
        </div>
      </div>
      <div className="affiliate-build-divider" />
    </div>
  );
}
