// Builds a printable instruction booklet in the style of classic brick-set manuals:
// cover render, wordless numbered steps with parts callouts, and a parts inventory.
// Browser-only (uses <canvas>); loaded on demand from the generator.
import { jsPDF } from 'jspdf';
import { COLOR_ORDER } from './layout.js';
import { renderBoxes, piecesToBoxes, baseplateBoxes, pieceBox } from './isoRender.js';

const PAGE = { w: 297, h: 210 }; // A4 landscape, mm
const STEP_BG = '#d6e4f1'; // pale blue step pages
const CALLOUT_BG = '#ffffff';
const INK = '#151515';
const BRAND_INK = '#17142c';
const BRAND_VIOLET = '#6246ea';
const BRAND_ORANGE = '#ff8a3d';
// Print render resolution: 6 px/mm ≈ 150 dpi, sharp on A4 and much smaller files than 200 dpi.
const PX_PER_MM = 6;
/** JPEG quality for the step renders (flat colours + outlines compress well). */
const JPEG_QUALITY = 0.82;
const PREVIEW_PX_PER_MM = 3.2; // on-screen preview in the booklet editor
let PX = PX_PER_MM; // resolution used by the current build
const ICON_MM_PER_STUD = 2.6;
const PLATE_GAP = 3; // studs between baseplates in the final model render

// Core PDF fonts only cover Latin-1; Slovak (č, ľ, ť, ň…) needs an embedded TTF.
let FONT = 'helvetica';

async function fontBase64(url) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

// Font files are fetched and encoded once, then reused by every PDF (the editor rebuilds often).
let fontDataPromise = null;
function loadFontData() {
  fontDataPromise ??= (async () => {
    const [{ default: regular }, { default: bold }] = await Promise.all([
      import('dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url'),
      import('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url'),
    ]);
    return Promise.all([fontBase64(regular), fontBase64(bold)]);
  })().catch((err) => {
    fontDataPromise = null;
    throw err;
  });
  return fontDataPromise;
}

async function embedUnicodeFont(doc) {
  const [r, b] = await loadFontData();
  doc.addFileToVFS('DejaVuSans.ttf', r);
  doc.addFont('DejaVuSans.ttf', 'dejavu', 'normal');
  doc.addFileToVFS('DejaVuSans-Bold.ttf', b);
  doc.addFont('DejaVuSans-Bold.ttf', 'dejavu', 'bold');
  return 'dejavu';
}

const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.replace('#', '').slice(i, i + 2), 16));
const fill = (doc, hex) => doc.setFillColor(...rgb(hex));
const draw = (doc, hex) => doc.setDrawColor(...rgb(hex));
const text = (doc, hex) => doc.setTextColor(...rgb(hex));
const yieldToUi = () => new Promise((r) => setTimeout(r, 0));

/** Place a canvas into a mm box, keeping its aspect ratio and centring it. */
function placeCanvas(doc, canvas, box, format = 'JPEG') {
  const ratio = canvas.width / canvas.height;
  let w = box.w;
  let h = w / ratio;
  if (h > box.h) {
    h = box.h;
    w = h * ratio;
  }
  const x = box.x + (box.w - w) / 2;
  const y = box.y + (box.h - h) / 2;
  const data = format === 'PNG' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  doc.addImage(data, format, x, y, w, h, undefined, 'FAST');
  return { x, y, w, h };
}

function stepBackground(doc) {
  fill(doc, STEP_BG);
  doc.rect(0, 0, PAGE.w, PAGE.h, 'F');
}

function pageNumber(doc, n) {
  doc.setFont(FONT, 'bold');
  doc.setFontSize(13);
  text(doc, INK);
  const right = n % 2 === 1;
  doc.text(String(n), right ? PAGE.w - 10 : 10, PAGE.h - 8, { align: right ? 'right' : 'left' });
}

/** Group a list of layout pieces into callout items (count per kind/size/colour). */
function countItems(pieces) {
  const map = new Map();
  for (const p of pieces) {
    const dims = `${Math.min(p.w, p.h)}x${Math.max(p.w, p.h)}`;
    const key = `${p.kind}:${p.shape ?? ''}:${dims}:${p.color}`;
    const item = map.get(key) ?? { kind: p.kind, shape: p.shape, dims, color: p.color, count: 0 };
    item.count += 1;
    map.set(key, item);
  }
  return [...map.values()].sort(
    (a, b) => COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color) || a.dims.localeCompare(b.dims, undefined, { numeric: true }),
  );
}

const iconCache = new Map();
/** Transparent PNG icon of one loose part, drawn at a common scale so sizes compare. */
function partIcon(item, maxWmm = 60) {
  const key = `${item.kind}:${item.shape ?? ''}:${item.round ? 'round' : ''}:${item.dims}:${item.color}`;
  if (!iconCache.has(key)) {
    const box = pieceBox(item);
    // Decorations are tiny next to bricks: draw them twice as large so their shape reads.
    const perStud = item.kind === 'deco' ? ICON_MM_PER_STUD * 2 : ICON_MM_PER_STUD;
    const mmPerStud = Math.min(perStud, maxWmm / (box.w + box.dep * 0.7));
    const canvas = renderBoxes([box], { scale: mmPerStud * PX, pad: 6 });
    iconCache.set(key, { canvas, wmm: canvas.width / PX, hmm: canvas.height / PX });
  }
  return iconCache.get(key);
}

/** White rounded parts box with icons and "2x" counts, wrapped to `maxW`. Returns its bottom y. */
function drawCallout(doc, items, x, y, maxW) {
  const pad = 4;
  const gap = 5;
  const labelH = 6;
  const rows = [];
  let row = [];
  let rowW = 0;
  for (const item of items) {
    const icon = partIcon(item, 45);
    const w = Math.max(icon.wmm, 10);
    if (row.length && rowW + gap + w > maxW - pad * 2) {
      rows.push(row);
      row = [];
      rowW = 0;
    }
    row.push({ item, icon, w });
    rowW += (row.length > 1 ? gap : 0) + w;
  }
  if (row.length) rows.push(row);
  const rowH = rows.map((r) => Math.max(...r.map((c) => c.icon.hmm)) + labelH);
  const width = Math.max(...rows.map((r) => r.reduce((s, c, i) => s + c.w + (i ? gap : 0), 0))) + pad * 2;
  const height = rowH.reduce((s, h) => s + h, 0) + pad * 2 + (rows.length - 1) * 2;

  fill(doc, CALLOUT_BG);
  draw(doc, '#8fa9c2');
  doc.setLineWidth(0.5);
  doc.roundedRect(x, y, width, height, 2.5, 2.5, 'FD');

  let cy = y + pad;
  rows.forEach((r, ri) => {
    let cx = x + pad;
    const iconH = rowH[ri] - labelH;
    for (const c of r) {
      placeCanvas(doc, c.icon.canvas, { x: cx, y: cy + iconH - c.icon.hmm, w: c.icon.wmm, h: c.icon.hmm }, 'PNG');
      doc.setFont(FONT, 'bold');
      doc.setFontSize(11);
      text(doc, INK);
      doc.text(`${c.item.count}x`, cx + 1, cy + iconH + 4.6);
      cx += c.w + gap;
    }
    cy += rowH[ri] + 2;
  });
  return y + height;
}

/** Numbered bag marker, shown where a new baseplate (sub-build) starts. */
function drawBag(doc, n, x, y) {
  fill(doc, '#ffffff');
  draw(doc, '#8fa9c2');
  doc.setLineWidth(0.5);
  doc.roundedRect(x, y + 3, 20, 22, 2, 2, 'FD');
  fill(doc, '#e9eef3');
  doc.rect(x + 0.4, y + 3.4, 19.2, 3.2, 'F');
  draw(doc, '#b7c6d4');
  doc.setLineWidth(0.3);
  for (let i = 0; i < 9; i++) doc.line(x + 1.5 + i * 2, y + 3.6, x + 1.5 + i * 2, y + 6.3);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(22);
  text(doc, INK);
  doc.text(String(n), x + 10, y + 20.5, { align: 'center' });
}

/**
 * All steps: per baseplate, one per letter (flat) or per brick layer (3D). Decorations
 * (ready-made designs) are added in one last step, once every brick is in place.
 */
function buildSteps(model) {
  const steps = [];
  model.plates.forEach((plate, pi) => {
    if (model.view === 'volume') {
      const bricks = plate.pieces.filter((p) => p.kind !== 'deco');
      const decos = plate.pieces.filter((p) => p.kind === 'deco');
      // A brick with nothing under it is held by the layer above: show it in that step.
      const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      const stepOf = new Map(
        bricks.map((p) => [p, p.z === 0 || bricks.some((q) => q.z === p.z - 1 && overlaps(p, q)) ? p.z : p.z + 1]),
      );
      const top = Math.max(-1, ...stepOf.values());
      for (let layer = 0; layer <= top; layer++) {
        const current = bricks.filter((p) => stepOf.get(p) === layer);
        if (current.length) steps.push({ plate: pi, current, done: bricks.filter((p) => stepOf.get(p) <= layer) });
      }
      if (decos.length) steps.push({ plate: pi, current: decos, done: plate.pieces });
    } else {
      const letters = [...new Set(plate.pieces.map((p) => p.letter))].sort((a, b) => a - b);
      for (const li of letters) {
        steps.push({ plate: pi, current: plate.pieces.filter((p) => p.letter === li), done: plate.pieces.filter((p) => p.letter <= li) });
      }
    }
  });
  return steps;
}

function plateScene(model, pi, pieces) {
  return [...baseplateBoxes(model.plates[pi]), ...piecesToBoxes(pieces, model.bp.h)];
}

function fullScene(model) {
  return model.plates.flatMap((plate, pi) => {
    const ox = model.plates.slice(0, pi).reduce((n, p) => n + p.w + PLATE_GAP, 0);
    return [...baseplateBoxes(plate, ox), ...piecesToBoxes(plate.pieces, model.bp.h, { offsetX: ox })];
  });
}

// Rendered brick images are cached per design, so editing texts in the booklet
// editor only re-lays out the pages instead of re-rendering every step.
const renderCache = new Map();
const RENDER_CACHE_MAX = 80;

function cachedImage(key, make) {
  if (renderCache.has(key)) return renderCache.get(key);
  const canvas = make();
  const img = { data: canvas.toDataURL('image/jpeg', JPEG_QUALITY), w: canvas.width, h: canvas.height };
  if (renderCache.size >= RENDER_CACHE_MAX) renderCache.delete(renderCache.keys().next().value);
  renderCache.set(key, img);
  return img;
}

/** Place a cached image into a mm box, keeping its aspect ratio and centring it. */
function placeImage(doc, img, box) {
  const ratio = img.w / img.h;
  let w = box.w;
  let h = w / ratio;
  if (h > box.h) {
    h = box.h;
    w = h * ratio;
  }
  doc.addImage(img.data, 'JPEG', box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h, undefined, 'FAST');
}

function renderInto(doc, key, boxes, box, background, frame = null) {
  const img = cachedImage(key, () =>
    renderBoxes(boxes, { width: Math.round(box.w * PX), height: Math.round(box.h * PX), pad: 10, background, frame }),
  );
  placeImage(doc, img, box);
}

/** Vertical gradient background for the cover render. */
function coverCanvas(boxes, wmm, hmm) {
  const w = Math.round(wmm * PX);
  const h = Math.round(hmm * PX);
  const art = renderBoxes(boxes, { width: w, height: h, pad: 40 });
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#4b33c9');
  g.addColorStop(0.6, '#a596ff');
  g.addColorStop(1, '#f1eeff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.8, w * 0.38, h * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(art, 0, 0);
  return canvas;
}

/** Page with the user's own text: a note card on the step-page background. */
function drawNotePage(doc, title, note, dedication) {
  stepBackground(doc);
  const x = 40;
  const w = PAGE.w - 80;
  doc.setFont(FONT, 'bold');
  doc.setFontSize(22);
  text(doc, INK);
  doc.text(title, x, 32);
  fill(doc, BRAND_VIOLET);
  doc.rect(x, 36, 28, 1.4, 'F');

  doc.setFont(FONT, 'normal');
  doc.setFontSize(14);
  const lineH = 7;
  // Keep paragraphs; wrap each one to the card width.
  const lines = note ? note.split(/\r?\n/).flatMap((para) => (para.trim() ? doc.splitTextToSize(para, w - 34) : [''])) : [];
  const shown = lines.slice(0, Math.floor((PAGE.h - 80) / lineH));
  const cardH = Math.max(40, shown.length * lineH + 22);
  fill(doc, '#ffffff');
  draw(doc, '#8fa9c2');
  doc.setLineWidth(0.5);
  doc.roundedRect(x, 46, w, cardH, 4, 4, 'FD');
  doc.setFont(FONT, 'bold');
  doc.setFontSize(54);
  text(doc, BRAND_VIOLET);
  doc.text('“', x + 6, 66);
  doc.setFont(FONT, 'normal');
  doc.setFontSize(14);
  text(doc, INK);
  shown.forEach((line, i) => doc.text(line, x + 26, 60 + i * lineH));
  if (dedication) {
    doc.setFont(FONT, 'bold');
    doc.setFontSize(13);
    text(doc, BRAND_VIOLET);
    doc.text(dedication, x + w - 6, 46 + cardH + 12, { align: 'right' });
  }
}

/** Optional text on a step page: a white speech-card in the bottom-left corner. */
function drawStepNote(doc, note) {
  doc.setFont(FONT, 'bold');
  doc.setFontSize(12);
  const lines = doc.splitTextToSize(note, 110).slice(0, 4);
  const w = Math.min(124, Math.max(...lines.map((l) => doc.getTextWidth(l))) + 16);
  const h = lines.length * 5.6 + 9;
  const y = PAGE.h - 16 - h;
  fill(doc, '#ffffff');
  draw(doc, BRAND_VIOLET);
  doc.setLineWidth(0.7);
  doc.roundedRect(12, y, w, h, 3, 3, 'FD');
  fill(doc, BRAND_VIOLET);
  doc.rect(12, y + 2.5, 1.6, h - 5, 'F');
  text(doc, INK);
  lines.forEach((l, i) => doc.text(l, 20, y + 7.6 + i * 5.6));
}

/** Every text a user can change; empty values fall back to the defaults. */
export const CUSTOM_FIELDS = ['coverTitle', 'coverSubtitle', 'dedication', 'noteTitle', 'note', 'tipsTitle', 'finalCaption', 'partsTitle', 'backText'];

const unicodeNeeded = (s) => /[^\u0000-ÿ–—‘’“”…€]/.test(s);

/**
 * Build the instruction booklet.
 * @param options.preview lower-resolution images for the on-screen editor preview
 * @param options.twoUp print layout: every page shrunk to A5, two per A4 portrait sheet
 *   (top and bottom, in page order) with a dashed cutting line between them
 * @param custom optional user texts: coverTitle, coverSubtitle, dedication, noteEnabled,
 *   noteTitle, note, tipsTitle, tips (array), stepNotes ({ [stepNo]: text }),
 *   finalCaption, partsTitle, backText. Empty strings use the defaults.
 * @returns the jsPDF document; `doc.pageMeta` lists each page's type for the editor.
 */
// Builds share module state (PX, FONT, the icon cache), so they run one at a time.
let queue = Promise.resolve();
export function buildInstructionsPdf(...args) {
  const run = queue.then(() => buildPdf(...args));
  queue = run.catch(() => {});
  return run;
}

async function buildPdf(model, t, custom = {}, { preview = false, twoUp = false } = {}) {
  PX = preview ? PREVIEW_PX_PER_MM : PX_PER_MM;
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const name = model.name.trim();
  const defaults = {
    coverTitle: name,
    coverSubtitle: `${model.view === 'volume' ? t.pdfViewVolume : t.pdfViewFlat} · ${t.pdfSizeLabel} ${model.size.toUpperCase()}`,
    noteTitle: t.pdfNoteTitle,
    tipsTitle: t.pdfTipsTitle,
    finalCaption: name,
    // Ready-made designs bring their own subtitle and tips.
    ...model.pdfDefaults,
    partsTitle: t.pdfPartsTitle,
    backText: t.pdfFooter,
  };
  const val = (k) => str(custom[k]) || defaults[k] || '';
  const dedication = str(custom.dedication);
  const note = str(custom.note);
  const noteEnabled = Boolean(custom.noteEnabled || note);
  const tips = Array.isArray(custom.tips) ? custom.tips.map(str).filter(Boolean) : model.pdfTips ?? t.pdfTips;
  const stepNotes = custom.stepNotes ?? {};

  iconCache.clear();
  // compress: deflate the page content streams (text, vector shapes) — lossless.
  // Two-up: one layout millimetre is 1/√2 mm on paper, so an A4 landscape page becomes
  // exactly A5 and two of them (297 × 420 layout units) fill an A4 portrait sheet.
  const doc = twoUp
    ? new jsPDF({ unit: 72 / 25.4 / Math.SQRT2, format: [PAGE.w, PAGE.h * 2], orientation: 'portrait', compress: true })
    : new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
  if (twoUp) {
    // Font sizes are in points, not layout units: shrink them by the same 1/√2 so every
    // text wraps and fits exactly as on the regular A4 page.
    const setSize = doc.setFontSize.bind(doc);
    const getSize = doc.getFontSize.bind(doc);
    doc.setFontSize = (size) => setSize(size / Math.SQRT2);
    doc.getFontSize = () => getSize() * Math.SQRT2;
  }
  const allText = [...CUSTOM_FIELDS.map(val), ...tips, ...Object.values(stepNotes)].join(' ');
  // Core fonts only cover Latin-1: embed DejaVu for Slovak, or whenever a custom text needs it.
  FONT = t.pdfFont === 'dejavu' || unicodeNeeded(allText) ? await embedUnicodeFont(doc) : 'helvetica';

  const steps = buildSteps(model);
  const multiPlate = model.plates.length > 1;
  // The colours are part of the key: recolouring the same name must not reuse old renders.
  const colorKey = model.plates.flatMap((p) => p.pieces.map((x) => x.color)).join(',');
  const designKey = `${PX}|${model.view}|${model.size}|${model.baseplate}|${name}|${colorKey}`;
  const pageMeta = [];
  let page = 0;
  /** Dashed line across the middle of a two-up sheet, where it is cut into two A5 pages. */
  const cutLine = () => {
    draw(doc, '#9aa3ad');
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([3, 3], 0);
    doc.line(0, PAGE.h, PAGE.w, PAGE.h);
    doc.setLineDashPattern([], 0);
  };
  const newPage = (meta) => {
    if (twoUp) {
      // Each page is drawn in its own graphics state; the bottom one is moved down half a sheet.
      if (page > 0) doc.internal.write('Q');
      if (page % 2 === 0) {
        if (page > 0) {
          cutLine();
          doc.addPage();
        }
        doc.internal.write('q');
      } else {
        doc.internal.write('q', `1 0 0 1 0 ${(-PAGE.h * doc.internal.scaleFactor).toFixed(3)} cm`);
      }
    } else if (page > 0) doc.addPage();
    page += 1;
    pageMeta.push(meta);
  };

  // ---- Cover: full-bleed render with the title and piece count ----
  newPage({ type: 'cover' });
  placeImage(
    doc,
    cachedImage(`${designKey}|cover`, () => coverCanvas(fullScene(model), PAGE.w, PAGE.h - 30)),
    { x: 0, y: 30, w: PAGE.w, h: PAGE.h - 30 },
  );
  fill(doc, BRAND_INK);
  doc.rect(0, 0, PAGE.w, 30, 'F');
  fill(doc, BRAND_VIOLET);
  doc.rect(0, 30, PAGE.w, 1.6, 'F');
  doc.setFont(FONT, 'bold');
  doc.setFontSize(30);
  text(doc, '#ffffff');
  doc.text(doc.splitTextToSize(val('coverTitle'), 170)[0], 14, 20);
  doc.setFontSize(12);
  text(doc, BRAND_ORANGE);
  doc.text(t.brand.toUpperCase(), PAGE.w - 14, 13, { align: 'right' });
  doc.setFont(FONT, 'normal');
  doc.setFontSize(10);
  text(doc, '#d9d4ff');
  doc.text(doc.splitTextToSize(val('coverSubtitle'), 100)[0], PAGE.w - 14, 21, { align: 'right' });
  if (dedication) {
    doc.setFont(FONT, 'bold');
    doc.setFontSize(15);
    const dw = Math.min(doc.getTextWidth(dedication) + 14, PAGE.w - 28);
    fill(doc, '#ffffff');
    doc.roundedRect(14, 38, dw, 12, 6, 6, 'F');
    text(doc, BRAND_INK);
    doc.text(doc.splitTextToSize(dedication, PAGE.w - 42)[0], 21, 46.2);
  }
  fill(doc, '#ffffff');
  doc.setLineWidth(0.8);
  draw(doc, BRAND_VIOLET);
  doc.roundedRect(PAGE.w - 52, PAGE.h - 30, 40, 18, 3, 3, 'FD');
  doc.setFont(FONT, 'bold');
  doc.setFontSize(20);
  text(doc, BRAND_INK);
  doc.text(String(model.totalPieces), PAGE.w - 32, PAGE.h - 19.5, { align: 'center' });
  doc.setFontSize(8);
  doc.text(t.pdfTotalPiecesLabel.toUpperCase(), PAGE.w - 32, PAGE.h - 14.5, { align: 'center' });

  // ---- Page with the user's own text (optional) ----
  if (noteEnabled) {
    newPage({ type: 'note' });
    drawNotePage(doc, val('noteTitle'), note, dedication);
    pageNumber(doc, page);
  }

  // ---- Before you start ----
  newPage({ type: 'tips' });
  stepBackground(doc);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(22);
  text(doc, INK);
  doc.text(doc.splitTextToSize(val('tipsTitle'), 140)[0], 20, 28);
  const tipGap = tips.length > 4 ? 24 : 22;
  tips.slice(0, 6).forEach((tip, i) => {
    const y = 46 + i * tipGap;
    fill(doc, BRAND_VIOLET);
    draw(doc, BRAND_VIOLET);
    doc.setLineWidth(0.6);
    doc.circle(27, y - 2, 6, 'FD');
    doc.setFont(FONT, 'bold');
    doc.setFontSize(14);
    text(doc, '#ffffff');
    doc.text(String(i + 1), 27, y + 0.6, { align: 'center' });
    doc.setFont(FONT, 'normal');
    doc.setFontSize(12.5);
    text(doc, INK);
    doc.text(doc.splitTextToSize(tip, 115).slice(0, 3), 38, y);
  });
  const dims = model.dimensionsCm;
  const facts = [
    [t.pdfStepsLabel, String(steps.length)],
    [t.pdfTotalPiecesLabel, String(model.totalPieces)],
    [t.pdfDimensionsLabel, t.pdfDimensions(dims.w, dims.d, dims.h)],
  ];
  fill(doc, '#ffffff');
  draw(doc, '#8fa9c2');
  doc.setLineWidth(0.5);
  doc.roundedRect(165, 40, 118, 14 + facts.length * 11, 3, 3, 'FD');
  facts.forEach(([k, v], i) => {
    doc.setFont(FONT, 'normal');
    doc.setFontSize(10);
    text(doc, '#4a5a6a');
    doc.text(k, 173, 52 + i * 11);
    // Shrink a long value (e.g. the size in cm next to "Hotové rozmery") so it never runs into its label.
    doc.setFont(FONT, 'bold');
    const room = 275 - 173 - doc.getTextWidth(k) - 4;
    let size = 12;
    doc.setFontSize(size);
    while (size > 8 && doc.getTextWidth(v) > room) doc.setFontSize((size -= 0.5));
    text(doc, INK);
    doc.text(v, 275, 52 + i * 11, { align: 'right' });
  });
  pageNumber(doc, page);

  // ---- Steps: one per page ----
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const stepNote = str(stepNotes[i + 1]);
    await yieldToUi();
    newPage({ type: 'step', step: i + 1 });
    stepBackground(doc);
    doc.setFont(FONT, 'bold');
    doc.setFontSize(40);
    text(doc, INK);
    doc.text(String(i + 1), 12, 27);
    const numW = doc.getTextWidth(String(i + 1));
    const calloutBottom = drawCallout(doc, countItems(step.current), 12 + numW + 6, 10, 190);
    const newPlate = multiPlate && (i === 0 || steps[i - 1].plate !== step.plate);
    if (newPlate) drawBag(doc, step.plate + 1, PAGE.w - 32, 8);
    const top = Math.max(calloutBottom, 34) + 4;
    const box = { x: 12, y: top, w: PAGE.w - 24, h: PAGE.h - top - 16 };
    // Every step is framed on the finished baseplate, so the scale never jumps between pages.
    const frame = plateScene(model, step.plate, model.plates[step.plate].pieces);
    renderInto(doc, `${designKey}|step${i}|${Math.round(box.h)}`, plateScene(model, step.plate, step.done), box, STEP_BG, frame);
    if (stepNote) drawStepNote(doc, stepNote);
    pageNumber(doc, page);
  }

  // ---- Finished model ----
  newPage({ type: 'final' });
  stepBackground(doc);
  renderInto(doc, `${designKey}|final`, fullScene(model), { x: 12, y: 14, w: PAGE.w - 24, h: PAGE.h - 34 }, STEP_BG);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(26);
  text(doc, INK);
  doc.text(doc.splitTextToSize(val('finalCaption'), 250)[0], PAGE.w / 2, PAGE.h - 14, { align: 'center' });
  pageNumber(doc, page);

  // ---- Parts inventory grid ----
  const items = [...model.inventory].sort((a, b) =>
    a.kind === 'baseplate' ? -1 : b.kind === 'baseplate' ? 1 : COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color) || a.dims.localeCompare(b.dims, undefined, { numeric: true }),
  );
  const cols = 6;
  const cellW = (PAGE.w - 24) / cols;
  const cellH = 40;
  const startY = 26;
  const perPage = cols * Math.floor((PAGE.h - startY - 16) / cellH);
  for (let i = 0; i < items.length; i++) {
    if (i % perPage === 0) {
      newPage({ type: 'parts' });
      stepBackground(doc);
      fill(doc, '#ffffff');
      draw(doc, '#8fa9c2');
      doc.setLineWidth(0.5);
      doc.roundedRect(8, 8, PAGE.w - 16, PAGE.h - 22, 3, 3, 'FD');
      doc.setFont(FONT, 'bold');
      doc.setFontSize(14);
      text(doc, INK);
      doc.text(doc.splitTextToSize(val('partsTitle'), 120)[0], 14, 18);
      doc.setFont(FONT, 'normal');
      doc.setFontSize(8);
      text(doc, '#4a5a6a');
      doc.text(t.pdfPartsIntro, PAGE.w - 14, 18, { align: 'right' });
      pageNumber(doc, page);
    }
    const k = i % perPage;
    const item = items[i];
    const x = 12 + (k % cols) * cellW;
    const y = startY + Math.floor(k / cols) * cellH;
    // Natural size (common stud scale) so a 2x2 looks smaller than a 2x6, like a real inventory.
    const icon = partIcon(item, cellW - 8);
    const iw = Math.min(icon.wmm, cellW - 4);
    const ih = Math.min(icon.hmm * (iw / icon.wmm), cellH - 14);
    placeCanvas(doc, icon.canvas, { x: x + 2, y: y + (cellH - 14 - ih), w: iw, h: ih }, 'PNG');
    doc.setFont(FONT, 'bold');
    doc.setFontSize(12);
    text(doc, INK);
    doc.text(`${item.count}x`, x + 3, y + cellH - 8);
    doc.setFont(FONT, 'normal');
    doc.setFontSize(8);
    text(doc, '#4a5a6a');
    doc.text(`${t.pdfPartsRef} ${item.part || '—'}`, x + 3, y + cellH - 3.5);
  }

  // ---- Back cover ----
  newPage({ type: 'back' });
  fill(doc, BRAND_INK);
  doc.rect(0, 0, PAGE.w, PAGE.h, 'F');
  fill(doc, BRAND_VIOLET);
  doc.rect(0, PAGE.h / 2 + 8, PAGE.w, 1.6, 'F');
  doc.setFont(FONT, 'bold');
  doc.setFontSize(18);
  text(doc, '#ffffff');
  // Two lines are moved up by one line so they stay above the violet stripe.
  const backLines = doc.splitTextToSize(val('backText'), 250).slice(0, 2);
  doc.text(backLines, PAGE.w / 2, PAGE.h / 2 - (backLines.length - 1) * 7.5, { align: 'center' });
  doc.setFont(FONT, 'normal');
  doc.setFontSize(8);
  text(doc, '#b7b0ec');
  doc.text(doc.splitTextToSize(t.pdfDisclaimer, 200), PAGE.w / 2, PAGE.h - 20, { align: 'center' });

  if (twoUp) {
    doc.internal.write('Q');
    cutLine();
  }
  doc.pageMeta = pageMeta;
  return doc;
}
