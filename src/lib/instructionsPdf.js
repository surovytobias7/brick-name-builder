// Builds a printable instruction booklet in the style of classic brick-set manuals:
// cover render, wordless numbered steps with parts callouts, and a parts inventory.
// Browser-only (uses <canvas>); loaded on demand from the generator.
import { jsPDF } from 'jspdf';
import { COLOR_ORDER } from './layout.js';
import { renderBoxes, piecesToBoxes, baseplateBoxes, pieceBox } from './isoRender.js';
import { buildSteps } from './steps.js';
import { startsPlate, stepScene, turnsModel } from './stepArt.js';

const PAGE = { w: 297, h: 210 }; // A4 landscape, mm
const STEP_BG = '#d6e4f1'; // pale blue step pages
const CALLOUT_BG = '#ffffff';
const INK = '#151515';
const BRAND_INK = '#17142c';
const BRAND_VIOLET = '#6246ea';
const BRAND_ORANGE = '#ff8a3d';
// Cover, styled like a toy box.
const COVER_ART = { x: 62, y: 44, w: PAGE.w - 66, h: PAGE.h - 48 }; // mm, where the model goes
const BOX_DARK = '#101820';
const MEGO_RED = '#e3000b';
const HINT_INK = '#4a5a6a';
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
// Renderer for models made of special pieces (designs/partsArt.js), loaded for those only.
let ART = null;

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
    let canvas;
    if (item.kind === 'part') {
      // Special pieces are small (most are 1 or 2 studs): draw them a bit larger.
      canvas = ART.renderPartIcon(item, ICON_MM_PER_STUD * 1.6 * PX);
    } else {
      const box = pieceBox(item);
      // Decorations are tiny next to bricks: draw them twice as large so their shape reads.
      const perStud = item.kind === 'deco' ? ICON_MM_PER_STUD * 2 : ICON_MM_PER_STUD;
      const mmPerStud = Math.min(perStud, maxWmm / (box.w + box.dep * 0.7));
      canvas = renderBoxes([box], { scale: mmPerStud * PX, pad: 6 });
    }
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

function renderInto(doc, key, boxes, box, background, frame = null, overlay = null) {
  const img = cachedImage(key, () =>
    renderBoxes(boxes, { width: Math.round(box.w * PX), height: Math.round(box.h * PX), pad: 10, background, frame, overlay }),
  );
  placeImage(doc, img, box);
}

/** Same for a model of special pieces: `parts` in the picture, framed on `frame`. */
function renderPartsInto(doc, key, parts, box, background, { frame = null, view = null, highlight = null } = {}) {
  const img = cachedImage(key, () => ART.renderParts(parts, { width: Math.round(box.w * PX), height: Math.round(box.h * PX), pad: 10, background, frame, view, highlight }));
  placeImage(doc, img, box);
}

/** Largest font size up to `max` at which `str` fits in `width` mm. */
function fitFont(doc, str, max, width) {
  doc.setFontSize(max);
  const w = doc.getTextWidth(str);
  if (w > width) doc.setFontSize((max * width) / w);
}

/**
 * Wrap `str` to `width` mm in as few lines as allowed, shrinking the font (from `max` pt)
 * until it fits; text is never cut. Up to `wrapBelow` pt it must fit on one line, below
 * that on `maxLines` lines. Leaves the chosen size set and returns the lines.
 */
function fitLines(doc, str, width, max, maxLines = 1, wrapBelow = Infinity) {
  let lines = [str];
  for (let size = max; size >= 4; size -= 0.5) {
    doc.setFontSize(size);
    lines = doc.splitTextToSize(str, width);
    if (lines.length <= (size >= wrapBelow ? 1 : maxLines)) return lines;
  }
  return lines;
}

/** Text with a thick outline: the stroke is drawn first so it stays outside the letters. */
function outlinedText(doc, str, x, y, fillHex, strokeHex, width, opts = {}) {
  draw(doc, strokeHex);
  doc.setLineWidth(width);
  text(doc, strokeHex);
  doc.text(str, x, y, { ...opts, renderingMode: 'fillThenStroke' });
  text(doc, fillHex);
  doc.text(str, x, y, { ...opts, renderingMode: 'fill' });
}

/** The MEGO badge: a red square with white outlined lettering. */
function drawMegoLogo(doc, x, y, size) {
  fill(doc, MEGO_RED);
  doc.roundedRect(x, y, size, size, size * 0.04, size * 0.04, 'F');
  doc.setFont(FONT, 'bold');
  fitFont(doc, 'MEGO', 80, size * 0.86);
  doc.setLineJoin('round');
  outlinedText(doc, 'MEGO', x + size / 2, y + size / 2 + doc.getFontSize() * 0.13, '#ffffff', '#151515', size * 0.045, { align: 'center' });
}

/** Danish flag (37 : 28) with its top left corner at x, y. */
function drawDanishFlag(doc, x, y, w) {
  const h = (w * 28) / 37;
  fill(doc, '#c8102e');
  doc.rect(x, y, w, h, 'F');
  fill(doc, '#ffffff');
  doc.rect(x + (w * 12) / 37, y, (w * 4) / 37, h, 'F');
  doc.rect(x, y + (h * 12) / 28, w, (h * 4) / 28, 'F');
}

/** A made-up five-digit set number, always the same for the same name. */
function setNumber(name) {
  let h = 7;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) % 50000;
  return String(40000 + h);
}

/**
 * Full-page box-front picture: sky with clouds, a distant sea, a tabletop, a light strip
 * on the left for the texts, and the model rendered into `area` (mm). `renderArt` (models
 * of special pieces) draws the model instead of `boxes`; it then stands on its feet.
 */
function coverCanvas(boxes, area, renderArt = null) {
  const w = Math.round(PAGE.w * PX);
  const h = Math.round(PAGE.h * PX);
  const mm = (v) => v * PX;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const size = { width: Math.round(mm(area.w)), height: Math.round(mm(area.h)), pad: 30 };
  const art = renderArt ? renderArt(size) : renderBoxes(boxes, size);
  // The baseplates alone, framed like the full model: they set the horizon and the shadow.
  // A model without baseplates casts its shadow from its own outline, its feet set the horizon.
  const plates = renderArt
    ? art
    : renderBoxes(
        boxes.filter((b) => b.base || b.color === 'baseplate'),
        { ...size, frame: boxes },
      );
  const plateTop = renderArt ? mm(area.y) + bottommostPixel(art) - mm(14) : mm(area.y) + topmostPixel(plates);
  // The horizon sits a little behind the plates, so the model stands on the table.
  const horizon = Math.min(h * 0.6, Math.max(h * 0.3, plateTop - mm(5)));
  const seaH = Math.max(mm(10), Math.min(mm(26), horizon - h * 0.24));

  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#2f86d6');
  sky.addColorStop(0.75, '#8ccaf2');
  sky.addColorStop(1, '#d6eefb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);
  for (const [x, y, sz] of [[212, 50, 11], [128, 46, 8], [272, 24, 9]]) {
    if (mm(y + sz * 0.3) < horizon - seaH - mm(2)) drawCloud(ctx, mm(x), mm(y), mm(sz));
  }
  drawSea(ctx, w, horizon - seaH, horizon, mm);
  const ground = ctx.createLinearGradient(0, horizon, 0, h);
  ground.addColorStop(0, '#e9e3d9');
  ground.addColorStop(1, '#bdb4a6');
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, w, h - horizon);
  // Wet sand and a line of foam where the water meets the beach.
  const wet = ctx.createLinearGradient(0, horizon, 0, horizon + mm(5));
  wet.addColorStop(0, 'rgba(160, 140, 110, 0.45)');
  wet.addColorStop(1, 'rgba(160, 140, 110, 0)');
  ctx.fillStyle = wet;
  ctx.fillRect(0, horizon, w, mm(5));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.moveTo(0, horizon - mm(0.6));
  for (let x = 0; x <= w; x += mm(2)) ctx.lineTo(x, horizon - mm(0.6) + Math.sin(x / mm(9)) * mm(0.5));
  for (let x = w; x >= 0; x -= mm(2)) ctx.lineTo(x, horizon + mm(0.9) + Math.sin(x / mm(7) + 1) * mm(0.6));
  ctx.closePath();
  ctx.fill();
  // Light strip behind the age, set number and piece count.
  const strip = ctx.createLinearGradient(0, 0, mm(78), 0);
  strip.addColorStop(0, 'rgba(255,255,255,0.8)');
  strip.addColorStop(0.6, 'rgba(255,255,255,0.45)');
  strip.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = strip;
  ctx.fillRect(0, 0, mm(78), h);
  // Contact shadow under the plates, then the model on top.
  ctx.save();
  ctx.shadowColor = 'rgba(40, 30, 20, 0.45)';
  ctx.shadowBlur = mm(3);
  ctx.shadowOffsetX = mm(1.2);
  ctx.shadowOffsetY = mm(2);
  ctx.drawImage(plates, mm(area.x), mm(area.y));
  ctx.restore();
  ctx.drawImage(art, mm(area.x), mm(area.y));
  return canvas;
}

/** Sea from `top` to `bottom`: deep blue at the horizon, turquoise near the shore, wave glints. */
function drawSea(ctx, w, top, bottom, mm) {
  const hgt = bottom - top;
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, '#1b5f9e');
  g.addColorStop(0.45, '#2f8fcc');
  g.addColorStop(1, '#6fd0e0');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, w, hgt);
  // A pale haze on the horizon line.
  const haze = ctx.createLinearGradient(0, top, 0, top + mm(2));
  haze.addColorStop(0, 'rgba(220, 240, 255, 0.7)');
  haze.addColorStop(1, 'rgba(220, 240, 255, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, top, w, mm(2));
  // Short white glints, smaller and closer together far away.
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const d = rnd(); // 0 = horizon, 1 = shore
    const y = top + mm(1.5) + d * (hgt - mm(3));
    const len = mm(1.5 + d * 6) * (0.6 + rnd() * 0.8);
    const x = rnd() * w;
    ctx.lineWidth = mm(0.25 + d * 0.35);
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.quadraticCurveTo(x, y - mm(0.3 + d * 0.5), x + len / 2, y);
    ctx.stroke();
  }
}

/** Last row (from the top) with a visible pixel. */
function bottommostPixel(canvas) {
  const { data, width, height } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 40) return y;
  }
  return 0;
}

/** First row (from the top) with a visible pixel. */
function topmostPixel(canvas) {
  const { data, width, height } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 40) return y;
  }
  return height;
}

/** A cartoon cloud: overlapping puffs with a flat, slightly shaded bottom. */
function drawCloud(ctx, cx, cy, s) {
  const base = cy + s * 0.3;
  const puffs = [[-1.25, 0, 0.5], [-0.55, -0.3, 0.68], [0.3, -0.45, 0.82], [1.1, -0.05, 0.58], [0.2, 0.05, 0.6]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - s * 3, cy - s * 3, s * 6, base - (cy - s * 3));
  ctx.clip();
  ctx.beginPath();
  for (const [dx, dy, r] of puffs) {
    ctx.moveTo(cx + dx * s + r * s, cy + dy * s);
    ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
  }
  const g = ctx.createLinearGradient(0, cy - s * 1.3, 0, base);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#f7fbff');
  g.addColorStop(1, '#cfe2f3');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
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

/** One line at the bottom of a step page, e.g. what the arrows with numbers mean. */
function drawHint(doc, hint) {
  doc.setFont(FONT, 'bold');
  fitFont(doc, hint, 12, PAGE.w - 60);
  text(doc, HINT_INK);
  doc.text(hint, PAGE.w / 2, PAGE.h - 8, { align: 'center' });
}

/** "3x" badge: how many copies of the decoration in this step to build. */
function drawTimes(doc, times) {
  const label = `${times}x`;
  doc.setFont(FONT, 'bold');
  doc.setFontSize(30);
  const w = doc.getTextWidth(label) + 12;
  fill(doc, '#ffffff');
  draw(doc, BRAND_VIOLET);
  doc.setLineWidth(1);
  doc.roundedRect(PAGE.w - 14 - w, 12, w, 18, 4, 4, 'FD');
  text(doc, INK);
  doc.text(label, PAGE.w - 14 - w / 2, 24.8, { align: 'center' });
}

/** Every text a user can change; empty values fall back to the defaults. */
export const CUSTOM_FIELDS = ['coverTitle', 'coverSubtitle', 'dedication', 'noteTitle', 'note', 'tipsTitle', 'finalCaption', 'partsTitle', 'backText'];

// Helvetica covers Latin-1, except for the few characters whose widths jsPDF's built-in
// metrics underestimate (¼ ½ ¾ × Ð Ý Þ ð þ; text would overrun where it was measured to
// fit). Those, and everything beyond Latin-1, use the embedded DejaVu font.
const unicodeNeeded = (s) => /[^\u0000-\u00BB\u00BF-\u00CF\u00D1-\u00D6\u00D8-\u00DC\u00DF-\u00EF\u00F1-\u00FD\u00FF–—‘’“”…€]/.test(s);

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
/** Download name; the A5 print layout gets its own suffix. */
export function pdfFileName(model, t, twoUp = false) {
  const name = model.fileName ?? t.fileName(model.name.trim());
  return twoUp ? name.replace(/\.pdf$/, '-tlac-a5.pdf') : name;
}

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Booklet texts: the user's own where given, otherwise the defaults. */
function bookletTexts(model, t, custom) {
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
  const note = str(custom.note);
  const tips = Array.isArray(custom.tips) ? custom.tips.map(str).filter(Boolean) : model.pdfTips ?? t.pdfTips;
  const stepNotes = custom.stepNotes ?? {};
  const allText = [...CUSTOM_FIELDS.map(val), ...tips, ...Object.values(stepNotes)].join(' ');
  return {
    name,
    val,
    dedication: str(custom.dedication),
    ownSubtitle: str(custom.coverSubtitle),
    note,
    noteEnabled: Boolean(custom.noteEnabled || note),
    tips,
    stepNotes,
    // Core fonts only cover Latin-1: embed DejaVu for Slovak, or whenever a custom text needs it.
    unicode: t.pdfFont === 'dejavu' || unicodeNeeded(allText),
  };
}

// Builds share module state (PX, FONT, the icon cache), so they run one at a time.
let queue = Promise.resolve();
export async function buildInstructionsPdf(model, t, custom = {}, options = {}) {
  const texts = bookletTexts(model, t, custom);
  // Fetch the font before queueing: a slow download must not hold up other builds.
  if (texts.unicode) await loadFontData();
  const run = queue.then(() => buildPdf(model, t, texts, options));
  queue = run.catch(() => {});
  return run;
}

async function buildPdf(model, t, texts, { preview = false, twoUp = false } = {}) {
  PX = preview ? PREVIEW_PX_PER_MM : PX_PER_MM;
  const { name, val, dedication, ownSubtitle, note, noteEnabled, tips, stepNotes } = texts;

  iconCache.clear();
  ART = model.kind === 'parts' ? await import('../designs/partsArt.js') : null;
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
  FONT = texts.unicode ? await embedUnicodeFont(doc) : 'helvetica';

  // Models of special pieces list their own steps (sub-builds, a head built sideways…).
  const steps = model.steps ?? buildSteps(model);
  const multiPlate = new Set(steps.map((s) => s.plate)).size > 1;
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

  // ---- Cover: styled like a toy box front ----
  newPage({ type: 'cover' });
  placeImage(
    doc,
    // A dedication sits under the title, so the model starts lower to keep clear of it.
    cachedImage(`${designKey}|cover|${dedication ? 'd' : ''}`, () => {
      const area = dedication ? { ...COVER_ART, y: COVER_ART.y + 14, h: COVER_ART.h - 14 } : COVER_ART;
      return ART ? coverCanvas(null, area, (size) => ART.renderParts(model.parts, size)) : coverCanvas(fullScene(model), area);
    }),
    { x: 0, y: 0, w: PAGE.w, h: PAGE.h },
  );
  doc.setLineJoin('round');
  // Top left: the MEGO badge, and the collection name in big outlined letters.
  drawMegoLogo(doc, 9, 10, 34);
  doc.setFont(FONT, 'bold');
  fitFont(doc, t.pdfCollection, 46, PAGE.w - 64);
  outlinedText(doc, t.pdfCollection, 51, 36, '#ffffff', '#151515', 2.4);
  // Under the badge: age and set number.
  doc.setFont(FONT, 'normal');
  doc.setFontSize(10);
  text(doc, BOX_DARK);
  doc.text(t.pdfAges, 10, 56);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(34);
  doc.text('6+', 9.4, 70);
  draw(doc, BOX_DARK);
  doc.setLineWidth(0.35);
  doc.line(10, 73.5, 47, 73.5);
  doc.setFontSize(17);
  doc.text(setNumber(name), 10, 81.5);
  if (dedication) {
    doc.setFont(FONT, 'bold');
    // Measured without kerning, like jsPDF draws it, so the pill always holds the text.
    const plainWidth = () => (doc.getStringUnitWidth(dedication, { doKerning: false }) * doc.internal.getFontSize()) / doc.internal.scaleFactor;
    let size = 14;
    doc.setFontSize(size);
    while (size > 4 && plainWidth() > PAGE.w - 64) doc.setFontSize((size -= 0.5));
    const line = dedication;
    const dw = plainWidth() + 14;
    fill(doc, '#ffffff');
    doc.roundedRect(PAGE.w - 12 - dw, 44, dw, 11, 5.5, 5.5, 'F');
    text(doc, BRAND_INK);
    doc.text(line, PAGE.w - 12 - dw / 2, 51.6, { align: 'center' });
  }
  // Bottom left: set name, piece count, "Made in Denmark" with the flag.
  // Title: one line down to 12 pt, then two lines (smaller only if it still does not fit).
  doc.setFont(FONT, 'bold');
  const titleLines = fitLines(doc, val('coverTitle'), 66, 20, 2, 12);
  text(doc, BOX_DARK);
  doc.text(titleLines, 10, PAGE.h - 46 - (titleLines.length - 1) * doc.getFontSize() * 0.43);
  if (ownSubtitle) {
    // Only a subtitle the user wrote (the default one stays off the box front), up to two lines.
    doc.setFont(FONT, 'normal');
    doc.text(fitLines(doc, ownSubtitle, 66, 9, 2), 10, PAGE.h - 40.5);
  }
  doc.setFont(FONT, 'bold');
  doc.setFontSize(30);
  const pieces = String(model.totalPieces);
  doc.text(pieces, 9.4, PAGE.h - 26);
  const pw = doc.getTextWidth(pieces);
  doc.setFontSize(15);
  doc.text(t.pdfPcs, 9.4 + pw + 1.5, PAGE.h - 26);
  draw(doc, BOX_DARK);
  doc.setLineWidth(0.35);
  doc.line(10, PAGE.h - 22.5, 57, PAGE.h - 22.5);
  drawDanishFlag(doc, 10, PAGE.h - 18.5, 10.5);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(9.5);
  doc.text(t.pdfMadeIn, 23, PAGE.h - 13.7);
  doc.setLineJoin('miter');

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
    // The last step of a model with sub-builds only joins them: no new pieces, no parts box.
    const calloutBottom = step.current.length ? drawCallout(doc, countItems(step.current), 12 + numW + 6, 10, 190) : 10;
    const newPlate = multiPlate && (i === 0 || steps[i - 1].plate !== step.plate);
    if (newPlate) drawBag(doc, step.plate + 1, PAGE.w - 32, 8);
    const top = Math.max(calloutBottom, 34) + 4;
    const box = { x: 12, y: top, w: PAGE.w - 24, h: PAGE.h - top - 16 };
    if (ART) {
      renderPartsInto(doc, `${designKey}|step${i}|${Math.round(box.h)}`, step.done, box, STEP_BG, { frame: step.frame, view: step.view, highlight: step.current });
      if (turnsModel(steps, i)) drawHint(doc, t.pdfTurnHint);
    } else {
      const { boxes, frame, overlay } = stepScene(model, step, startsPlate(steps, i));
      renderInto(doc, `${designKey}|step${i}|${Math.round(box.h)}`, boxes, box, STEP_BG, frame, overlay);
      if (overlay) drawHint(doc, t.pdfGuideHint);
      if (step.times > 1) drawTimes(doc, step.times);
    }
    if (stepNote) drawStepNote(doc, stepNote);
    pageNumber(doc, page);
  }

  // ---- Finished model ----
  newPage({ type: 'final' });
  stepBackground(doc);
  const finalBox = { x: 12, y: 14, w: PAGE.w - 24, h: PAGE.h - 34 };
  if (ART) renderPartsInto(doc, `${designKey}|final`, model.parts, finalBox, STEP_BG);
  else renderInto(doc, `${designKey}|final`, fullScene(model), finalBox, STEP_BG);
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
  }

  // ---- Back cover ----
  newPage({ type: 'back' });
  fill(doc, BRAND_INK);
  doc.rect(0, 0, PAGE.w, PAGE.h, 'F');
  fill(doc, BRAND_VIOLET);
  doc.rect(0, PAGE.h / 2 + 8, PAGE.w, 1.6, 'F');
  drawMegoLogo(doc, PAGE.w / 2 - 16, 34, 32);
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
