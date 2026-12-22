import React, { Suspense, lazy, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { useCustomText, countCustom } from '../lib/customText.js';

// The editor pulls in pdf.js and the PDF builder, so it is only loaded when opened.
const BookletEditor = lazy(() => import('./BookletEditor.jsx'));

/**
 * "Build it" card: open the booklet editor (preview + custom texts) or download the PDF.
 * `storageKey` keeps the texts of a ready-made design apart from the generator's.
 * `editorDownloads`: more downloads for the editor, [{ id, label, title, run(model, custom) }].
 */
export default function BuildBox({ model, storageKey, title, hint, printLabel, printShort, printHint, editorDownloads }) {
  const { t } = useI18n();
  const [status, setStatus] = useState('idle');
  const [editorOpen, setEditorOpen] = useState(false);
  const customApi = useCustomText(storageKey);
  const customCount = countCustom(customApi.custom);

  /** `twoUp`: the print layout, two A5 pages on every A4 sheet (shown when `printLabel` is set). */
  const download = async (twoUp = false) => {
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
      const { buildInstructionsPdf, pdfFileName } = await import('../lib/instructionsPdf.js');
      const doc = await buildInstructionsPdf(model, t, customApi.custom, { twoUp });
      doc.save(pdfFileName(model, t, twoUp));
      setStatus('idle');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  const openEditor = () => {
    if (!model.fits) return setStatus('need-fit');
    if (!model.hasPieces) return setStatus('need-name');
    setStatus('idle');
    return setEditorOpen(true);
  };

  const ready = model.fits && model.hasPieces;

  return (
    <div className="card build-card">
      <h2 className="card__title">{title ?? t.buildTitle}</h2>
      <p className="build-card__hint">{hint ?? t.buildHint}</p>

      <button type="button" className="button button--soft editor-open" onClick={openEditor} disabled={!model.fits}>
        <span>{t.editorOpen}</span>
        {customCount > 0 && <span className="customize__badge">{t.customCount(customCount)}</span>}
      </button>

      <button type="button" className="button button--primary pdf-button" onClick={() => download()} disabled={status === 'busy' || !model.fits}>
        {status === 'busy' ? t.instructionsGenerating : t.instructionsCta}
      </button>
      {printLabel && (
        <>
          <button type="button" className="button button--soft print-button" onClick={() => download(true)} disabled={status === 'busy' || !model.fits}>
            {printLabel}
          </button>
          {printHint && <p className="build-card__hint print-hint">{printHint}</p>}
        </>
      )}
      <p className="build-card__status" role="status" aria-live="polite">
        {status === 'error'
          ? t.instructionsError
          : status === 'need-name'
            ? t.instructionsNeedName
            : status === 'need-fit' || !model.fits
              ? t.needFit
              : ''}
      </p>

      {editorOpen && ready && (
        <Suspense fallback={null}>
          <BookletEditor
            model={model}
            customApi={customApi}
            printLabel={printLabel && (printShort ?? printLabel)}
            moreDownloads={editorDownloads}
            onClose={() => setEditorOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
