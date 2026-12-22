import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildInstructionsPdf, pdfFileName } from '../lib/instructionsPdf.js';
import { openPdf, renderPage } from '../lib/pdfPreview.js';
import { LIMITS, MAX_TIPS } from '../lib/customText.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

const THUMB_PX = 220;
/** A text is saved (and the preview rebuilt) after this long without typing, or on blur. */
const COMMIT_MS = 800;
/** Background thumbnail refresh waits until the user has stopped typing for this long. */
const TYPING_QUIET_MS = 1200;
const sameMeta = (a, b) => a && b && a.type === b.type && (a.step ?? 0) === (b.step ?? 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const idle = () => new Promise((r) => (window.requestIdleCallback ? window.requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 30)));

/**
 * One labelled text input / textarea with a character counter.
 * Typing only updates the field itself (instant); the value is handed to `onChange`
 * after a short pause, when the field loses focus or when it disappears (page switch,
 * dialog closed), so the PDF preview is not rebuilt on every keystroke. `onTyping` gets
 * { commit, drop }: hand over a text that is still waiting, or forget it.
 */
function TextField({ id, label, value, placeholder, max, onChange, onTyping, area = false, rows = 4 }) {
  const Tag = area ? 'textarea' : 'input';
  const [draft, setDraft] = useState(null); // typed but not handed over yet; null = nothing waiting
  const timer = useRef(null);
  const latest = useRef(null);
  latest.current = { draft, value, onChange };
  const text = draft ?? value;

  const drop = () => {
    clearTimeout(timer.current);
    latest.current.draft = null;
    setDraft(null);
  };
  const commit = () => {
    const { draft: d, value: v, onChange: change } = latest.current;
    drop();
    if (d !== null && d !== v) change(d);
  };
  useEffect(() => commit, []); // eslint-disable-line react-hooks/exhaustive-deps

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
        value={text}
        onBlur={commit}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          latest.current.draft = next;
          clearTimeout(timer.current);
          timer.current = setTimeout(commit, COMMIT_MS);
          onTyping?.({ commit, drop });
        }}
      />
      <span className="customize__count">
        {text.length}/{max}
      </span>
    </div>
  );
}

/**
 * Full-screen booklet editor: live preview of every PDF page (rendered with pdf.js)
 * and the texts of the selected page. Texts are stored via the custom-text API.
 * `moreDownloads`: other PDFs made with the same texts, [{ id, label, title, run(model, custom) }].
 */
export default function BookletEditor({ model, customApi, printLabel, moreDownloads = [], onClose }) {
  const { t } = useI18n();
  const { custom, set, setNoteEnabled, editTips, setStepNote, resetFields, clear } = customApi;
  const customRef = useRef(custom);
  customRef.current = custom;
  const [pages, setPages] = useState([]); // [{ meta, thumb }]
  const [selected, setSelected] = useState({ type: 'cover' });
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const [large, setLarge] = useState(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const pdfRef = useRef(null);
  const genRef = useRef(0);
  const largeRef = useRef(0);
  const dialogRef = useRef(null);
  const stageRef = useRef(null);
  const typingAt = useRef(0);
  const typed = useRef(null); // the text field typed in last
  const onTyping = (field) => {
    typingAt.current = performance.now();
    typed.current = field;
  };

  const defaults = useMemo(
    () => ({
      coverTitle: model.name.trim(),
      coverSubtitle: `${model.view === 'volume' ? t.pdfViewVolume : t.pdfViewFlat} · ${t.pdfSizeLabel} ${model.size.toUpperCase()}`,
      noteTitle: t.pdfNoteTitle,
      tipsTitle: t.pdfTipsTitle,
      finalCaption: model.name.trim(),
      partsTitle: t.pdfPartsTitle,
      backText: t.pdfFooter,
      ...model.pdfDefaults,
    }),
    [model, t],
  );

  const largeWidth = () => Math.min(1600, Math.round((stageRef.current?.clientWidth || 900) * Math.min(window.devicePixelRatio || 1, 2)));
  /** Show page `n` large, unless another page is asked for before it is ready. */
  const showLarge = async (pdf, n) => {
    const request = ++largeRef.current;
    const url = await renderPage(pdf, n, largeWidth());
    if (request === largeRef.current) setLarge(url);
  };

  // Rebuild the PDF (debounced) whenever the design or a text changes.
  useEffect(() => {
    const gen = ++genRef.current;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const doc = await buildInstructionsPdf(model, t, custom, { preview: true });
        if (gen !== genRef.current) return;
        const pdf = await openPdf(doc.output('arraybuffer'));
        if (gen !== genRef.current) {
          pdf.destroy(); // replaced or closed meanwhile: nobody else knows this document
          return;
        }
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
        await showLarge(pdf, current + 1);
        if (gen !== genRef.current) return;
        setBusy(false);
        // Thumbnails: the current page first, the rest in idle time and never while typing.
        const order = [current + 1, ...Array.from({ length: pdf.numPages }, (_, i) => i + 1).filter((n) => n !== current + 1)];
        for (const n of order) {
          while (performance.now() - typingAt.current < TYPING_QUIET_MS) {
            await sleep(250);
            if (gen !== genRef.current) return;
          }
          await idle();
          if (gen !== genRef.current) return;
          const thumb = await renderPage(pdf, n, THUMB_PX);
          if (gen !== genRef.current) return;
          setPages((old) => old.map((p, j) => (j === n - 1 ? { ...p, thumb } : p)));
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
    }, 120);
    return () => clearTimeout(timer);
  }, [model, t, custom]);

  // Large render of the selected page.
  const index = Math.max(0, pages.findIndex((p) => sameMeta(p.meta, selected)));
  useEffect(() => {
    const pdf = pdfRef.current;
    if (pdf && pages.length) showLarge(pdf, index + 1).catch(() => {}); // a newer preview replaced this document
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dialog behaviour: Esc closes, focus moves into the dialog, page behind does not scroll.
  // Only once, when it opens: `onClose` is new on every edit, and running this again would
  // take the focus out of the text field being typed in.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current();
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      genRef.current += 1; // anything still rendering is now stale
      largeRef.current += 1;
      pdfRef.current?.destroy();
    };
  }, []);

  /** Run `make(texts)` with the texts as they are now, including one still being typed. */
  const runDownload = async (make) => {
    // A button can be pressed without the text field losing focus (screen readers, voice control).
    typed.current?.commit();
    setDownloading(true);
    setDownloadFailed(false);
    try {
      await sleep(0); // let React apply the text first
      await make(customRef.current);
    } catch (err) {
      console.error(err);
      setDownloadFailed(true);
    } finally {
      setDownloading(false);
    }
  };
  // The preview uses low-resolution images; the download is built again at print quality.
  // `twoUp`: the print layout, two A5 pages on every A4 sheet.
  const download = (twoUp = false) =>
    runDownload(async (texts) => {
      const doc = await buildInstructionsPdf(model, t, texts, { twoUp });
      doc.save(pdfFileName(model, t, twoUp));
    });

  const pageName = (meta) => (meta.type === 'step' ? t.editorPageNames.step(meta.step) : t.editorPageNames[meta.type]);
  const current = pages[index]?.meta ?? selected;
  const defaultTips = model.pdfTips ?? t.pdfTips;
  const tips = custom.tips ?? defaultTips;
  const changeTips = (edit) => editTips((own) => edit(own ?? defaultTips));

  const addNotePage = () => {
    setNoteEnabled(true);
    setSelected({ type: 'note' });
  };
  const removeNotePage = () => {
    typed.current?.drop();
    setNoteEnabled(false);
    setSelected({ type: 'cover' });
  };

  const resetTexts = (reset) => {
    typed.current?.drop(); // a text still waiting would come back after the reset
    reset();
  };

  let fields = null;
  let resetPage = null;
  switch (current.type) {
    case 'cover':
      fields = (
        <>
          <TextField onTyping={onTyping} id="ed-cover-title" label={t.fieldTitle} value={custom.coverTitle} placeholder={defaults.coverTitle} max={LIMITS.coverTitle} onChange={(v) => set('coverTitle', v)} />
          <TextField onTyping={onTyping} id="ed-cover-sub" label={t.fieldSubtitle} value={custom.coverSubtitle} placeholder={t.subtitlePlaceholder} max={LIMITS.coverSubtitle} onChange={(v) => set('coverSubtitle', v)} />
          <TextField onTyping={onTyping} id="ed-dedication" label={t.dedicationLabel} value={custom.dedication} placeholder={t.dedicationPlaceholder} max={LIMITS.dedication} onChange={(v) => set('dedication', v)} />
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
          <TextField onTyping={onTyping} id="ed-note-title" label={t.fieldTitle} value={custom.noteTitle} placeholder={defaults.noteTitle} max={LIMITS.noteTitle} onChange={(v) => set('noteTitle', v)} />
          <TextField onTyping={onTyping} id="ed-note" label={t.fieldText} value={custom.note} placeholder={t.notePlaceholder} max={LIMITS.note} onChange={(v) => set('note', v)} area rows={8} />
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
          <TextField onTyping={onTyping} id="ed-tips-title" label={t.fieldTitle} value={custom.tipsTitle} placeholder={defaults.tipsTitle} max={LIMITS.tipsTitle} onChange={(v) => set('tipsTitle', v)} />
          {tips.map((tip, i) => (
            <div className="editor__tip" key={i}>
              <TextField
                onTyping={onTyping} id={`ed-tip-${i}`}
                label={t.fieldTip(i + 1)}
                value={tip}
                max={LIMITS.tip}
                area
                rows={2}
                onChange={(v) => changeTips((list) => list.map((x, j) => (j === i ? v : x)))}
              />
              <button
                type="button"
                className="editor__tip-remove"
                onClick={() => {
                  typed.current?.commit(); // before the rows below move up
                  changeTips((list) => list.filter((_, j) => j !== i));
                }}
              >
                {t.removeTip}
              </button>
            </div>
          ))}
          {tips.length < MAX_TIPS && (
            <button type="button" className="editor__add" onClick={() => changeTips((list) => [...list, ''])}>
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
          onTyping={onTyping} id={`ed-step-${current.step}`}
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
      fields = <TextField onTyping={onTyping} id="ed-final" label={t.fieldCaption} value={custom.finalCaption} placeholder={defaults.finalCaption} max={LIMITS.finalCaption} onChange={(v) => set('finalCaption', v)} />;
      resetPage = () => resetFields(['finalCaption']);
      break;
    case 'parts':
      fields = (
        <>
          <TextField onTyping={onTyping} id="ed-parts" label={t.fieldTitle} value={custom.partsTitle} placeholder={defaults.partsTitle} max={LIMITS.partsTitle} onChange={(v) => set('partsTitle', v)} />
          <p className="field__help">{t.partsHint}</p>
        </>
      );
      resetPage = () => resetFields(['partsTitle']);
      break;
    case 'back':
      fields = <TextField onTyping={onTyping} id="ed-back" label={t.fieldText} value={custom.backText} placeholder={defaults.backText} max={LIMITS.backText} onChange={(v) => set('backText', v)} area rows={3} />;
      resetPage = () => resetFields(['backText']);
      break;
    default:
  }

  // Portal into <body>: the side panel is position:sticky (its own stacking context),
  // which would otherwise let the 3D preview paint above the dialog.
  return createPortal(
    <div className="editor-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="editor" role="dialog" aria-modal="true" aria-labelledby="editor-title" tabIndex={-1} ref={dialogRef}>
        <header className={`editor__bar${moreDownloads.length ? ' editor__bar--many' : ''}`}>
          <h2 id="editor-title" className="editor__title">
            {t.editorTitle}
            <span className="editor__name">{model.name.trim()}</span>
          </h2>
          <div className="editor__bar-actions">
            {moreDownloads.map((d) => (
              <button key={d.id} type="button" className="button button--soft editor__download" title={d.title} disabled={downloading} onClick={() => runDownload((texts) => d.run(model, texts))}>
                {d.label}
              </button>
            ))}
            {printLabel && (
              <button type="button" className="button button--soft editor__download" disabled={downloading} onClick={() => download(true)}>
                {printLabel}
              </button>
            )}
            <button type="button" className="button button--primary editor__download" disabled={downloading} onClick={() => download()}>
              {downloading ? t.instructionsGenerating : t.instructionsCta}
            </button>
            <button type="button" className="editor__close" onClick={onClose} aria-label={t.editorClose}>
              ×
            </button>
          </div>
        </header>
        {downloadFailed && (
          <p className="editor__error editor__error--download" role="alert">
            {t.instructionsError}
          </p>
        )}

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
            {/* New fields for every page: a text still waiting is saved to the page it was typed on. */}
            <React.Fragment key={`${current.type}-${current.step ?? 0}`}>{fields}</React.Fragment>
            <div className="editor__fields-footer">
              <p className="field__help">{t.editorDefaultHint}</p>
              <div className="editor__resets">
                {resetPage && (
                  <button type="button" className="customize__clear" onClick={() => resetTexts(resetPage)}>
                    {t.resetPage}
                  </button>
                )}
                <button type="button" className="customize__clear" onClick={() => resetTexts(clear)}>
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
