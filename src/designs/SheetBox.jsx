import React, { useState } from 'react';
import { loadCustomText } from '../lib/customText.js';
import { downloadSheet } from './downloadSheet.js';
import { DS } from './strings.js';

/**
 * "One sheet" card: the whole plan on one A4 page, or as a folding mini booklet, with the
 * booklet texts saved under `storageKey`.
 */
export default function SheetBox({ model, storageKey }) {
  const [status, setStatus] = useState('idle');

  const download = async (layout) => {
    setStatus('busy');
    try {
      await downloadSheet(model, layout, loadCustomText(storageKey));
      setStatus('idle');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  const busy = status === 'busy';
  return (
    <div className="card build-card sheet-card">
      <h2 className="card__title">{DS.sheetTitle}</h2>
      <p className="build-card__hint">{DS.sheetHint}</p>
      <button type="button" className="button button--soft sheet-button" onClick={() => download('sheet')} disabled={busy}>
        {DS.sheetButton}
      </button>
      <button type="button" className="button button--soft sheet-button" onClick={() => download('zine')} disabled={busy}>
        {DS.zineButton}
      </button>
      <p className="build-card__hint print-hint">{DS.zineHint}</p>
      <p className="build-card__status" role="status" aria-live="polite">
        {busy ? DS.sheetBusy : status === 'error' ? DS.sheetError : ''}
      </p>
    </div>
  );
}
