// Builds a printable instruction booklet in the style of classic brick-set manuals:
// cover render, wordless numbered steps with parts callouts, and a parts inventory.
// Browser-only (uses <canvas>); loaded on demand from the generator.
import { jsPDF } from 'jspdf';
import { COLOR_CYCLE } from './layout.js';
import { renderBoxes, piecesToBoxes, baseplateBoxes, pieceBox } from './isoRender.js';

const PAGE = { w: 297, h: 210 }; // A4 landscape, mm
const STEP_BG = '#d6e4f1'; // pale blue step pages
const CALLOUT_BG = '#ffffff';
const INK = '#151515';
const BRAND_INK = '#17142c';
const BRAND_VIOLET = '#6246ea';
const BRAND_ORANGE = '#ff8a3d';
const PX_PER_MM = 8; // render resolution (~200 dpi)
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

async function embedUnicodeFont(doc) {
  const [{ default: regular }, { default: bold }] = await Promise.all([
    import('dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url'),
    import('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url'),
  ]);
  const [r, b] = await Promise.all([fontBase64(regular), fontBase64(bold)]);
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
  const data = format === 'PNG' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9);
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
    const key = `${p.kind}:${dims}:${p.color}`;
    const item = map.get(key) ?? { kind: p.kind, dims, color: p.color, count: 0 };
    item.count += 1;
    map.set(key, item);
  }
  return [...map.values()].sort(
    (a, b) => COLOR_CYCLE.indexOf(a.color) - COLOR_CYCLE.indexOf(b.color) || a.dims.localeCompare(b.dims, undefined, { numeric: true }),
  );
}

const iconCache = new Map();
/** Transparent PNG icon of one loose part, drawn at a common scale so sizes compare. */
function partIcon(item, maxWmm = 60) {
  const key = `${item.kind}:${item.dims}:${item.color}`;
  if (!iconCache.has(key)) {
    const box = pieceBox(item);
    const mmPerStud = Math.min(ICON_MM_PER_STUD, maxWmm / (box.w + box.dep * 0.7));
    const canvas = renderBoxes([box], { scale: mmPerStud * PX_PER_MM, pad: 6 });
    iconCache.set(key, { canvas, wmm: canvas.width / PX_PER_MM, hmm: canvas.height / PX_PER_MM });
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

/** All steps: per baseplate, one per letter (flat) or per brick layer (3D). */
function buildSteps(model) {
  const steps = [];
  model.plates.forEach((plate, pi) => {
    if (model.view === 'volume') {
      const top = Math.max(-1, ...plate.pieces.map((p) => p.z));
      for (let layer = 0; layer <= top; layer++) {
        steps.push({ plate: pi, current: plate.pieces.filter((p) => p.z === layer), done: plate.pieces.filter((p) => p.z <= layer) });
      }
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

function renderInto(doc, boxes, box, background) {
  const canvas = renderBoxes(boxes, { width: Math.round(box.w * PX_PER_MM), height: Math.round(box.h * PX_PER_MM), pad: 10, background });
  return placeCanvas(doc, canvas, box);
}

/** Vertical gradient background for the cover render. */
function coverCanvas(boxes, wmm, hmm) {
  const w = Math.round(wmm * PX_PER_MM);
  const h = Math.round(hmm * PX_PER_MM);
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
function drawNotePage(doc, t, note, dedication) {
  stepBackground(doc);
  const x = 40;
  const w = PAGE.w - 80;
  doc.setFont(FONT, 'bold');
  doc.setFontSize(22);
  text(doc, INK);
  doc.text(t.pdfNoteTitle, x, 32);
  fill(doc, BRAND_VIOLET);
  doc.rect(x, 36, 28, 1.4, 'F');

  doc.setFont(FONT, 'normal');
  doc.setFontSize(14);
  const lineH = 7;
  // Keep paragraphs; wrap each one to the card width.
  const lines = note.split(/\r?\n/).flatMap((para) => (para.trim() ? doc.splitTextToSize(para, w - 34) : ['']));
  const maxLines = Math.floor((PAGE.h - 80) / lineH);
  const shown = lines.slice(0, maxLines);
  const cardH = Math.max(40, shown.length * lineH + 22);
  fill(doc, '#ffffff');
  draw(doc, '#8fa9c2');
  doc.setLineWidth(0.5);
  doc.roundedRect(x, 46, w, cardH, 4, 4, 'FD');
  // Big opening quote mark as decoration.
  doc.setFont(FONT, 'bold');
  doc.setFontSize(54);
  text(doc, BRAND_VIOLET);
  doc.text('\u201C', x + 6, 66);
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

/**
 * @param custom optional { dedication, note } typed by the user; the dedication is
 *   printed on the cover, the note gets its own page after the cover.
 */
export async function buildInstructionsPdf(model, t, custom = {}) {
  const dedication = (custom.dedication ?? '').trim();
  const note = (custom.note ?? '').trim();
  iconCache.clear();
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  // Core fonts only cover Latin-1: embed DejaVu for Slovak, or whenever the custom text needs it.
  const needsUnicode = t.pdfFont === 'dejavu' || /[^\u0000-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u20ac]/.test(dedication + note);
  FONT = needsUnicode ? await embedUnicodeFont(doc) : 'helvetica';
  const name = model.name.trim();
  const steps = buildSteps(model);
  const multiPlate = model.plates.length > 1;
  let page = 1;

  // ---- Cover: full-bleed render with the name and piece count ----
  placeCanvas(doc, coverCanvas(fullScene(model), PAGE.w, PAGE.h - 30), { x: 0, y: 30, w: PAGE.w, h: PAGE.h - 30 });
  fill(doc, BRAND_INK);
  doc.rect(0, 0, PAGE.w, 30, 'F');
  fill(doc, BRAND_VIOLET);
  doc.rect(0, 30, PAGE.w, 1.6, 'F');
  doc.setFont(FONT, 'bold');
  doc.setFontSize(30);
  text(doc, '#ffffff');
  doc.text(name, 14, 20);
  doc.setFontSize(12);
  text(doc, BRAND_ORANGE);
  doc.text(t.brand.toUpperCase(), PAGE.w - 14, 13, { align: 'right' });
  doc.setFont(FONT, 'normal');
  doc.setFontSize(10);
  text(doc, '#d9d4ff');
  doc.text(`${model.view === 'volume' ? t.pdfViewVolume : t.pdfViewFlat} · ${t.pdfSizeLabel} ${model.size.toUpperCase()}`, PAGE.w - 14, 21, { align: 'right' });
  // Optional dedication: a white pill under the title band.
  if (dedication) {
    doc.setFont(FONT, 'bold');
    doc.setFontSize(15);
    const dw = Math.min(doc.getTextWidth(dedication) + 14, PAGE.w - 28);
    fill(doc, '#ffffff');
    doc.roundedRect(14, 38, dw, 12, 6, 6, 'F');
    text(doc, BRAND_INK);
    doc.text(doc.splitTextToSize(dedication, PAGE.w - 42)[0], 21, 46.2);
  }
  // Piece-count badge, bottom right
  fill(doc, '#ffffff');
  draw(doc, INK);
  doc.setLineWidth(0.8);
  draw(doc, BRAND_VIOLET);
  doc.roundedRect(PAGE.w - 52, PAGE.h - 30, 40, 18, 3, 3, 'FD');
  doc.setFont(FONT, 'bold');
  doc.setFontSize(20);
  text(doc, BRAND_INK);
  doc.text(String(model.totalPieces), PAGE.w - 32, PAGE.h - 19.5, { align: 'center' });
  doc.setFontSize(8);
  doc.text(t.pdfTotalPiecesLabel.toUpperCase(), PAGE.w - 32, PAGE.h - 14.5, { align: 'center' });

  // ---- Custom note page (optional) ----
  if (note) {
    doc.addPage();
    page += 1;
    drawNotePage(doc, t, note, dedication);
    pageNumber(doc, page);
  }

  // ---- Before you start ----
  doc.addPage();
  page += 1;
  stepBackground(doc);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(22);
  text(doc, INK);
  doc.text(t.pdfTipsTitle, 20, 28);
  t.pdfTips.forEach((tip, i) => {
    const y = 48 + i * 22;
    fill(doc, BRAND_VIOLET);
    draw(doc, BRAND_VIOLET);
    doc.setLineWidth(0.6);
    doc.circle(27, y - 2, 6, 'FD');
    doc.setFont(FONT, 'bold');
    doc.setFontSize(14);
    text(doc, '#ffffff');
    doc.text(String(i + 1), 27, y + 0.6, { align: 'center' });
    doc.setFont(FONT, 'normal');
    doc.setFontSize(13);
    doc.text(doc.splitTextToSize(tip, 115), 38, y);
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
    doc.setFont(FONT, 'bold');
    doc.setFontSize(12);
    text(doc, INK);
    doc.text(v, 275, 52 + i * 11, { align: 'right' });
  });
  pageNumber(doc, page);

  // ---- Steps: one per page, wordless ----
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    await yieldToUi();
    doc.addPage();
    page += 1;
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
    renderInto(doc, plateScene(model, step.plate, step.done), { x: 12, y: top, w: PAGE.w - 24, h: PAGE.h - top - 16 }, STEP_BG);
    pageNumber(doc, page);
  }

  // ---- Finished model ----
  doc.addPage();
  page += 1;
  stepBackground(doc);
  renderInto(doc, fullScene(model), { x: 12, y: 14, w: PAGE.w - 24, h: PAGE.h - 34 }, STEP_BG);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(26);
  text(doc, INK);
  doc.text(name, PAGE.w / 2, PAGE.h - 14, { align: 'center' });
  pageNumber(doc, page);

  // ---- Parts inventory grid ----
  const items = [...model.inventory].sort((a, b) =>
    a.kind === 'baseplate' ? -1 : b.kind === 'baseplate' ? 1 : COLOR_CYCLE.indexOf(a.color) - COLOR_CYCLE.indexOf(b.color) || a.dims.localeCompare(b.dims, undefined, { numeric: true }),
  );
  const cols = 6;
  const cellW = (PAGE.w - 24) / cols;
  const cellH = 40;
  const startY = 26;
  const perPage = cols * Math.floor((PAGE.h - startY - 16) / cellH);
  for (let i = 0; i < items.length; i++) {
    if (i % perPage === 0) {
      doc.addPage();
      page += 1;
      stepBackground(doc);
      fill(doc, '#ffffff');
      draw(doc, '#8fa9c2');
      doc.setLineWidth(0.5);
      doc.roundedRect(8, 8, PAGE.w - 16, PAGE.h - 22, 3, 3, 'FD');
      doc.setFont(FONT, 'bold');
      doc.setFontSize(14);
      text(doc, INK);
      doc.text(t.pdfPartsTitle, 14, 18);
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
  doc.addPage();
  page += 1;
  fill(doc, BRAND_INK);
  doc.rect(0, 0, PAGE.w, PAGE.h, 'F');
  fill(doc, BRAND_VIOLET);
  doc.rect(0, PAGE.h / 2 + 8, PAGE.w, 1.6, 'F');
  doc.setFont(FONT, 'bold');
  doc.setFontSize(18);
  text(doc, '#ffffff');
  doc.text(t.pdfFooter, PAGE.w / 2, PAGE.h / 2, { align: 'center' });
  doc.setFont(FONT, 'normal');
  doc.setFontSize(8);
  text(doc, '#b7b0ec');
  doc.text(doc.splitTextToSize(t.pdfDisclaimer, 200), PAGE.w / 2, PAGE.h - 20, { align: 'center' });

  return doc;
}
