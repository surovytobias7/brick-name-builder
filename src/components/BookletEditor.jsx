import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildInstructionsPdf } from '../lib/instructionsPdf.js';
import { openPdf, renderPage } from '../lib/pdfPreview.js';
import { LIMITS, MAX_TIPS } from '../lib/customText.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

const THUMB_PX = 220;
const sameMeta = (a, b) => a && b && a.type === b.type && (a.step ?? 0) === (b.step ?? 0);

/** One labelled text input / textarea with a character counter. */
function TextField({ id, label, value, placeholder, max, onChange, area = false, rows = 4 }) {
  const Tag = area ? 'textarea' : 'input';
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <Tag
        id={id}
        className={`text-field${area ? ' text-field--area' : ''}`}
        {...(area ? { rows } : { type: 'text' })}
        maxLength={max}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <span className="customize__count">
        {value.length}/{max}
      </span>
    </div>
  );
}

/**
 * Full-screen booklet editor: live preview of every PDF page (rendered with pdf.js)
 * and the texts of the selected page. Texts are stored via the custom-text API.
 */
export default function BookletEditor({ model, customApi, onClose }) {
  const { t } = useI18n();
  const { custom, set, setNoteEnabled, setTips, setStepNote, resetFields, clear } = customApi;
  const [pages, setPages] = useState([]); // [{ meta, thumb }]
  const [selected, setSelected] = useState({ type: 'cover' });
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const [large, setLarge] = useState(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const pdfRef = useRef(null);
  const genRef = useRef(0);
  const dialogRef = useRef(null);
  const stageRef = useRef(null);

  const defaults = useMemo(
    () => ({
      coverTitle: model.name.trim(),
      coverSubtitle: `${model.view === 'volume' ? t.pdfViewVolume : t.pdfViewFlat} · ${t.pdfSizeLabel} ${model.size.toUpperCase()}`,
      noteTitle: t.pdfNoteTitle,
      tipsTitle: t.pdfTipsTitle,
      finalCaption: model.name.trim(),
      partsTitle: t.pdfPartsTitle,
      backText: t.pdfFooter,
    }),
    [model, t],
  );

  const largeWidth = () => Math.min(1600, Math.round((stageRef.current?.clientWidth || 900) * Math.min(window.devicePixelRatio || 1, 2)));

  // Rebuild the PDF (debounced) whenever the design or a text changes.
  useEffect(() => {
    const gen = ++genRef.current;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const doc = await buildInstructionsPdf(model, t, custom, { preview: true });
        if (gen !== genRef.current) return;
        const pdf = await openPdf(doc.output('arraybuffer'));
        if (gen !== genRef.current) return;
        // Release the previous document a little later: its thumbnails may still be rendering.
        const previous = pdfRef.current;
        if (previous) setTimeout(() => previous.destroy(), 4000);
        pdfRef.current = pdf;
        // Show the page list straight away (keeping old thumbnails where pages match),
        // then refresh the thumbnails one by one.
        setPages((old) => doc.pageMeta.map((meta, i) => ({ meta, thumb: sameMeta(old[i]?.meta, meta) ? old[i].thumb : null })));
        setFailed(false);
        // The page being looked at comes first; thumbnails follow.
        const current = Math.max(0, doc.pageMeta.findIndex((m) => sameMeta(m, selectedRef.current)));
        const largeUrl = await renderPage(pdf, current + 1, largeWidth());
        if (gen !== genRef.current) return;
        setLarge(largeUrl);
        setBusy(false);
        for (let i = 1; i <= pdf.numPages; i++) {
          const thumb = await renderPage(pdf, i, THUMB_PX);
          if (gen !== genRef.current) return;
          setPages((old) => old.map((p, j) => (j === i - 1 ? { ...p, thumb } : p)));
        }
      } catch (err) {
        // Errors from a preview that has already been replaced are expected; ignore them.
        if (gen === genRef.current) {
          console.error(err);
          setFailed(true);
        }
      } finally {
        if (gen === genRef.current) setBusy(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [model, t, custom]);

  // Large render of the selected page.
  const index = Math.max(0, pages.findIndex((p) => sameMeta(p.meta, selected)));
  useEffect(() => {
    const pdf = pdfRef.current;
    if (!pdf || !pages.length) return undefined;
    let cancelled = false;
    renderPage(pdf, index + 1, largeWidth())
      .then((url) => !cancelled && setLarge(url))
      .catch(() => {}); // a newer preview replaced this document
    return () => {
      cancelled = true;
    };
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dialog behaviour: Esc closes, focus moves into the dialog, page behind does not scroll.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      genRef.current += 1; // anything still rendering is now stale
      pdfRef.current?.destroy();
    };
  }, [onClose]);

  // The preview uses low-resolution images; the download is built again at print quality.
  const download = async () => {
    setDownloading(true);
    try {
      const doc = await buildInstructionsPdf(model, t, custom);
      doc.save(t.fileName(model.name.trim()));
    } finally {
      setDownloading(false);
    }
  };

  const pageName = (meta) => (meta.type === 'step' ? t.editorPageNames.step(meta.step) : t.editorPageNames[meta.type]);
  const current = pages[index]?.meta ?? selected;
  const tips = custom.tips ?? t.pdfTips;

  const addNotePage = () => {
    setNoteEnabled(true);
    setSelected({ type: 'note' });
  };
  const removeNotePage = () => {
    setNoteEnabled(false);
    setSelected({ type: 'cover' });
  };

  let fields = null;
  let resetPage = null;
  switch (current.type) {
    case 'cover':
      fields = (
        <>
          <TextField id="ed-cover-title" label={t.fieldTitle} value={custom.coverTitle} placeholder={defaults.coverTitle} max={LIMITS.coverTitle} onChange={(v) => set('coverTitle', v)} />
          <TextField id="ed-cover-sub" label={t.fieldSubtitle} value={custom.coverSubtitle} placeholder={defaults.coverSubtitle} max={LIMITS.coverSubtitle} onChange={(v) => set('coverSubtitle', v)} />
          <TextField id="ed-dedication" label={t.dedicationLabel} value={custom.dedication} placeholder={t.dedicationPlaceholder} max={LIMITS.dedication} onChange={(v) => set('dedication', v)} />
          {!custom.noteEnabled && (
            <button type="button" className="editor__add" onClick={addNotePage}>
              {t.notePageAdd}
              <small>{t.notePageHint}</small>
            </button>
          )}
        </>
      );
      resetPage = () => resetFields(['coverTitle', 'coverSubtitle', 'dedication']);
      break;
    case 'note':
      fields = (
        <>
          <TextField id="ed-note-title" label={t.fieldTitle} value={custom.noteTitle} placeholder={defaults.noteTitle} max={LIMITS.noteTitle} onChange={(v) => set('noteTitle', v)} />
          <TextField id="ed-note" label={t.fieldText} value={custom.note} placeholder={t.notePlaceholder} max={LIMITS.note} onChange={(v) => set('note', v)} area rows={8} />
          <button type="button" className="editor__remove" onClick={removeNotePage}>
            {t.notePageRemove}
          </button>
        </>
      );
      resetPage = () => resetFields(['noteTitle', 'note']);
      break;
    case 'tips':
      fields = (
        <>
          <TextField id="ed-tips-title" label={t.fieldTitle} value={custom.tipsTitle} placeholder={defaults.tipsTitle} max={LIMITS.tipsTitle} onChange={(v) => set('tipsTitle', v)} />
          {tips.map((tip, i) => (
            <div className="editor__tip" key={i}>
              <TextField
                id={`ed-tip-${i}`}
                label={t.fieldTip(i + 1)}
                value={tip}
                max={LIMITS.tip}
                area
                rows={2}
                onChange={(v) => setTips(tips.map((x, j) => (j === i ? v : x)))}
              />
              <button type="button" className="editor__tip-remove" onClick={() => setTips(tips.filter((_, j) => j !== i))}>
                {t.removeTip}
              </button>
            </div>
          ))}
          {tips.length < MAX_TIPS && (
            <button type="button" className="editor__add" onClick={() => setTips([...tips, ''])}>
              {t.addTip}
            </button>
          )}
        </>
      );
      resetPage = () => resetFields(['tipsTitle', 'tips']);
      break;
    case 'step':
      fields = (
        <TextField
          id={`ed-step-${current.step}`}
          label={t.fieldStepNote}
          value={custom.stepNotes[current.step] ?? ''}
          placeholder={t.stepNotePlaceholder}
          max={LIMITS.stepNote}
          area
          rows={4}
          onChange={(v) => setStepNote(current.step, v)}
        />
      );
      resetPage = () => setStepNote(current.step, '');
      break;
    case 'final':
      fields = <TextField id="ed-final" label={t.fieldCaption} value={custom.finalCaption} placeholder={defaults.finalCaption} max={LIMITS.finalCaption} onChange={(v) => set('finalCaption', v)} />;
      resetPage = () => resetFields(['finalCaption']);
      break;
    case 'parts':
      fields = (
        <>
          <TextField id="ed-parts" label={t.fieldTitle} value={custom.partsTitle} placeholder={defaults.partsTitle} max={LIMITS.partsTitle} onChange={(v) => set('partsTitle', v)} />
          <p className="field__help">{t.partsHint}</p>
        </>
      );
      resetPage = () => resetFields(['partsTitle']);
      break;
    case 'back':
      fields = <TextField id="ed-back" label={t.fieldText} value={custom.backText} placeholder={defaults.backText} max={LIMITS.backText} onChange={(v) => set('backText', v)} area rows={3} />;
      resetPage = () => resetFields(['backText']);
      break;
    default:
  }

  // Portal into <body>: the side panel is position:sticky (its own stacking context),
  // which would otherwise let the 3D preview paint above the dialog.
  return createPortal(
    <div className="editor-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="editor" role="dialog" aria-modal="true" aria-labelledby="editor-title" tabIndex={-1} ref={dialogRef}>
        <header className="editor__bar">
          <h2 id="editor-title" className="editor__title">
            {t.editorTitle}
            <span className="editor__name">{model.name.trim()}</span>
          </h2>
          <div className="editor__bar-actions">
            <button type="button" className="button button--primary editor__download" disabled={downloading} onClick={download}>
              {downloading ? t.instructionsGenerating : t.instructionsCta}
            </button>
            <button type="button" className="editor__close" onClick={onClose} aria-label={t.editorClose}>
              ×
            </button>
          </div>
        </header>

        <div className="editor__body">
          <nav className="editor__pages" aria-label={t.editorPages}>
            {pages.map(({ meta, thumb }, i) => (
              <React.Fragment key={`${meta.type}${meta.step ?? ''}${i}`}>
                <button
                  type="button"
                  className={`editor__thumb${i === index ? ' is-active' : ''}${(meta.type === 'step' && custom.stepNotes[meta.step]) || meta.type === 'note' ? ' has-text' : ''}`}
                  onClick={() => setSelected(meta)}
                  aria-current={i === index ? 'page' : undefined}
                >
                  {thumb ? <img src={thumb} alt="" /> : <span className="editor__thumb-placeholder" aria-hidden="true" />}
                  <span>
                    {i + 1}. {pageName(meta)}
                  </span>
                </button>
                {meta.type === 'cover' && !custom.noteEnabled && (
                  <button type="button" className="editor__thumb editor__thumb--add" onClick={addNotePage}>
                    <span>{t.notePageAdd}</span>
                  </button>
                )}
              </React.Fragment>
            ))}
          </nav>

          <div className="editor__stage" ref={stageRef}>
            {failed ? (
              <p className="editor__error">{t.editorFailed}</p>
            ) : (
              large && <img className="editor__page" src={large} alt={pageName(current)} />
            )}
            {busy && (
              <div className="editor__busy" role="status">
                {t.editorRendering}
              </div>
            )}
          </div>

          <aside className="editor__fields">
            <h3 className="editor__fields-title">
              {t.editorTexts}
              <span>{pageName(current)}</span>
            </h3>
            {fields}
            <div className="editor__fields-footer">
              <p className="field__help">{t.editorDefaultHint}</p>
              <div className="editor__resets">
                {resetPage && (
                  <button type="button" className="customize__clear" onClick={resetPage}>
                    {t.resetPage}
                  </button>
                )}
                <button type="button" className="customize__clear" onClick={clear}>
                  {t.resetAll}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>,
    document.body,
  );
}
