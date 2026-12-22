// One-sheet building plans for the ready-made designs, as a PDF of a single A4 page:
//   'sheet'  every step on one A4 portrait page, in a grid, with the parts list on top;
//   'zine'   an A4 landscape page in four tall pages that folds zigzag (no cutting) into
//            a little booklet: cover and parts, the steps, the finished model.
// Pages are drawn on a canvas (renders, texts and all) and placed as one image.
// Browser only; loaded on demand.
import { jsPDF } from 'jspdf';
import { renderBoxes, piecesToBoxes, baseplateBoxes, pieceBox, sceneBounds } from './isoRender.js';
import { buildSteps } from './steps.js';
import { startsPlate, stepScene, turnsModel } from './stepArt.js';
import { COLOR_ORDER } from './layout.js';
import { clipText, onePageTexts, wrapLines } from './onePageTexts.js';

const PX = 6; // pixels per mm (about 150 dpi)
const mm = (v) => Math.round(v * PX);
const STEP_BG = '#d6e4f1';
const LINE = '#8fa9c2';
const INK = '#151515';
const MUTED = '#4a5a6a';
const VIOLET = '#6246ea';
const DISPLAY = "'Fredoka Variable', 'Nunito Variable', system-ui, sans-serif";
const BODY = "'Nunito Variable', system-ui, sans-serif";

/** Pieces counted by kind, size and colour, like a parts callout lists them. */
function countPieces(pieces) {
  const map = new Map();
  for (const p of pieces) {
    const dims = `${Math.min(p.w, p.h)}x${Math.max(p.w, p.h)}`;
    const key = `${p.kind}:${p.shape ?? ''}:${dims}:${p.color}`;
    const item = map.get(key) ?? { kind: p.kind, shape: p.shape, type: p.type, params: p.params, dims, color: p.color, count: 0 };
    item.count += 1;
    map.set(key, item);
  }
  return [...map.values()].sort((a, b) => COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color) || a.dims.localeCompare(b.dims, undefined, { numeric: true }));
}

/**
 * Steps and pictures of a model, whether it is made of bricks on a base or of special
 * pieces. `size`: a step picture's proportions.
 */
async function artFor(model) {
  if (model.kind === 'parts') {
    const art = await import('../designs/partsArt.js');
    return {
      steps: model.steps,
      step: (step, w, h) => art.renderParts(step.done, { width: w, height: h, pad: mm(1.5), frame: step.frame, view: step.view, highlight: step.current }),
      size: (step) => {
        const c = art.renderParts([], { scale: 20, pad: 0, frame: step.frame ?? step.done, view: step.view });
        return { w: c.width, h: c.height };
      },
      final: (w, h) => art.renderParts(model.parts, { width: w, height: h, pad: mm(1.5) }),
      icon: (item, perStud) => art.renderPartIcon(item, perStud * 1.5),
      hint: (step) => (turnsModel(model.steps, model.steps.indexOf(step)) ? 'turnHint' : null),
    };
  }
  const scene = (pi, pieces) => [...baseplateBoxes(model.plates[pi]), ...piecesToBoxes(pieces, model.bp.h)];
  const steps = buildSteps(model);
  const shown = new Map(steps.map((step, i) => [step, stepScene(model, step, startsPlate(steps, i))]));
  return {
    steps,
    step: (step, w, h) => {
      const { boxes, frame, overlay } = shown.get(step);
      return renderBoxes(boxes, { width: w, height: h, pad: mm(1.5), frame, overlay });
    },
    size: (step) => {
      const b = sceneBounds(shown.get(step).frame);
      return { w: b.maxX - b.minX, h: b.maxY - b.minY };
    },
    hint: (step) => (shown.get(step).overlay ? 'guideHint' : null),
    final: (w, h) => renderBoxes(scene(0, model.plates[0].pieces), { width: w, height: h, pad: mm(1.5) }),
    icon: (item, perStud) => {
      const box = pieceBox(item);
      return renderBoxes([box], { scale: item.kind === 'deco' ? perStud * 1.6 : perStud, pad: 4 });
    },
  };
}

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = mm(0.3);
    ctx.stroke();
  }
}

/** Draw `img` centred inside the box, scaled down (never up past `maxScale`) to fit. */
function drawFit(ctx, img, x, y, w, h, maxScale = 1) {
  const s = Math.min(w / img.width, h / img.height, maxScale);
  ctx.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
}

/**
 * Parts box: icons in a row with "2x" under each, shrunk to fit `maxW` (two rows if
 * that keeps them bigger). Returns its height. `dry` only measures.
 */
function partsBox(ctx, icons, x, y, maxW, maxH, { label = mm(3.2), dry = false } = {}) {
  const pad = mm(1.2);
  const gap = mm(1.6);
  const layout = (rows) => {
    const per = Math.ceil(icons.length / rows);
    const lines = Array.from({ length: rows }, (_, r) => icons.slice(r * per, (r + 1) * per)).filter((l) => l.length);
    const naturalW = Math.max(...lines.map((l) => l.reduce((s, c) => s + c.canvas.width, 0) + gap * (l.length - 1)));
    const lineH = lines.map((l) => Math.max(...l.map((c) => c.canvas.height)));
    const naturalH = lineH.reduce((s, h) => s + h + label, 0);
    const scale = Math.min(1, (maxW - pad * 2) / naturalW, (maxH - pad * 2) / naturalH);
    return { lines, lineH, scale, w: naturalW * scale + pad * 2, h: naturalH * scale + pad * 2 };
  };
  let best = layout(1);
  for (let rows = 2; rows <= Math.min(4, icons.length); rows++) {
    const next = layout(rows);
    if (next.scale > best.scale * 1.15) best = next;
  }
  if (dry) return best;
  roundRect(ctx, x, y, best.w, best.h, mm(1.5), '#ffffff', LINE);
  let cy = y + pad;
  best.lines.forEach((line, i) => {
    let cx = x + pad;
    const ih = best.lineH[i] * best.scale;
    for (const c of line) {
      const w = c.canvas.width * best.scale;
      const h = c.canvas.height * best.scale;
      ctx.drawImage(c.canvas, cx, cy + ih - h, w, h);
      ctx.fillStyle = INK;
      ctx.font = `700 ${Math.max(mm(1.8), Math.round(label * 0.78 * Math.max(best.scale, 0.75)))}px ${BODY}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`${c.count}x`, cx + mm(0.3), cy + ih + label * best.scale * 0.85 + mm(0.4));
      cx += w + gap * best.scale;
    }
    cy += ih + label * best.scale;
  });
  return best;
}

const NOTE_LINE = 1.25; // line height of a user's text, in font sizes

/**
 * Break a user's text to fit `maxW` × `maxH`: the largest font (up to `size`) that fits,
 * cut short (`cut`) if even the smallest does not. Leaves that font set.
 */
function fitNote(ctx, str, maxW, maxH, size = mm(2.8)) {
  const measure = (s) => ctx.measureText(s).width;
  let lines;
  for (; ; size -= 1) {
    ctx.font = `600 ${size}px ${BODY}`;
    lines = wrapLines(str, maxW, measure);
    if (lines.length * size * NOTE_LINE <= maxH || size <= mm(1.6)) break;
  }
  const room = Math.max(1, Math.floor(maxH / (size * NOTE_LINE)));
  const cut = lines.length > room;
  if (cut) lines = [...lines.slice(0, room - 1), clipText(lines[room - 1], maxW, measure, true)];
  return { size, lines, h: lines.length * size * NOTE_LINE, cut };
}

/**
 * A step's picture with the user's note in the box: the note under the picture or to the
 * left of it, whichever holds the whole note; if both do, whichever leaves the picture bigger.
 */
function drawNoted(ctx, art, step, note, x, y, w, h) {
  const PAD = mm(1.5); // the pictures' own margin
  const natural = art.size(step);
  const scale = (pw, ph) => Math.min((pw - PAD * 2) / natural.w, (ph - PAD * 2) / natural.h);
  const under = fitNote(ctx, note, w, h * 0.4);
  const beside = fitNote(ctx, note, Math.round(w * 0.5), h);
  const gap = mm(0.8);
  const underBox = { x, y, w, h: Math.round(h - under.h - gap) };
  const besideBox = { x: x + Math.round(w * 0.5) + gap, y, w: Math.round(w * 0.5) - gap, h };
  const onSide = under.cut === beside.cut ? scale(besideBox.w, besideBox.h) > scale(underBox.w, underBox.h) : under.cut;
  const [text, box] = onSide ? [beside, besideBox] : [under, underBox];
  ctx.font = `600 ${text.size}px ${BODY}`;
  ctx.fillStyle = INK;
  ctx.textBaseline = 'top';
  text.lines.forEach((line, i) => ctx.fillText(line, x, y + h - text.h + i * text.size * NOTE_LINE));
  ctx.drawImage(art.step(step, box.w, box.h), box.x, box.y);
}

/** One numbered step: number, parts box, picture, the user's note; a bag tag where a sub-build starts. */
function drawStep(ctx, art, iconsFor, step, n, bag, texts, x, y, w, h) {
  const note = texts.stepNotes[n];
  roundRect(ctx, x, y, w, h, mm(2), STEP_BG, LINE);
  const pad = mm(1.6);
  const numSize = Math.min(mm(8), h * 0.2);
  ctx.fillStyle = INK;
  ctx.font = `700 ${numSize}px ${DISPLAY}`;
  ctx.textBaseline = 'top';
  ctx.fillText(String(n), x + pad, y + pad);
  const numW = ctx.measureText(String(n)).width;
  let top = y + pad + numSize;
  let right = x + pad + numW; // where the number and the parts box end
  const icons = iconsFor(step.current);
  if (icons.length) {
    const boxX = x + pad + numW + mm(1.8);
    const box = partsBox(ctx, icons, boxX, y + pad, x + w - pad - boxX - (bag || step.times > 1 ? mm(7) : 0), h * 0.36);
    top = Math.max(top, y + pad + box.h);
    right = boxX + box.w;
  }
  if (bag) {
    const bx = x + w - pad - mm(6);
    roundRect(ctx, bx, y + pad, mm(6), mm(7), mm(1), '#ffffff', LINE);
    ctx.fillStyle = INK;
    ctx.font = `700 ${mm(4.6)}px ${DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(String(bag), bx + mm(3), y + pad + mm(1.4));
    ctx.textAlign = 'left';
  }
  if (step.times > 1) {
    // How many copies of this decoration to build.
    ctx.fillStyle = VIOLET;
    ctx.font = `700 ${mm(4.6)}px ${DISPLAY}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(`${step.times}x`, x + w - pad, y + pad);
    ctx.textAlign = 'left';
  }
  const iw = Math.round(w - pad * 2);
  let bottom = y + h - pad;
  const hint = texts[art.hint(step)];
  if (hint) {
    // What the arrows mean, or that the model is turned around for this step.
    ctx.fillStyle = MUTED;
    ctx.textBaseline = 'alphabetic';
    fitText(ctx, hint, x + pad, y + h - pad, iw, mm(2.4), 600, BODY);
    bottom -= mm(2.8);
  }
  // The picture goes under the parts box, or beside it where that makes it clearly bigger.
  const under = { x: x + pad, y: top + mm(0.5), w: iw, h: Math.round(bottom - top - mm(0.5)) };
  const besideY = y + pad + (bag || step.times > 1 ? mm(7) : 0);
  const besideX = Math.round(right + mm(1));
  const beside = { x: besideX, y: besideY, w: Math.round(x + w - pad - besideX), h: Math.round(bottom - besideY) };
  const natural = art.size(step);
  const scale = (b) => Math.min((b.w - mm(3)) / natural.w, (b.h - mm(3)) / natural.h);
  const spot = !note && scale(beside) > scale(under) * 1.2 ? beside : under;
  if (spot.w <= 4 || spot.h <= 4) return;
  if (note) drawNoted(ctx, art, step, note, spot.x, spot.y, spot.w, spot.h);
  else ctx.drawImage(art.step(step, spot.w, spot.h), spot.x, spot.y);
}

/** Does the heading font have every letter of `str`? (Fredoka lacks č, ď, ť, ľ, ň…) */
function inDisplayFont(ctx, str) {
  const width = (fallback) => {
    ctx.font = `700 40px 'Fredoka Variable', ${fallback}`;
    return ctx.measureText(str).width;
  };
  return Math.abs(width('monospace') - width('serif')) < 0.01;
}

/** Text that shrinks to fit `maxW`, cut short if it still does not. Headings with letters the heading font lacks use the body font throughout. */
function fitText(ctx, str, x, y, maxW, size, weight = 700, family = DISPLAY) {
  if (family === DISPLAY && !inDisplayFont(ctx, str)) [weight, family] = [800, BODY];
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 8 && ctx.measureText(str).width > maxW) ctx.font = `${weight} ${(s -= 2)}px ${family}`;
  ctx.fillText(clipText(str, maxW, (t) => ctx.measureText(t).width), x, y);
}

function newCanvas(wmm, hmm) {
  const c = document.createElement('canvas');
  c.width = mm(wmm);
  c.height = mm(hmm);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return { canvas: c, ctx };
}

/** Load the fonts for `text`: they come in parts, by the characters needed. */
async function loadFonts(text) {
  if (!document.fonts?.load) return;
  await Promise.all([`700 20px ${DISPLAY}`, `700 20px ${BODY}`, `400 20px ${BODY}`].map((f) => document.fonts.load(f, text).catch(() => null)));
}

/** Bag numbers: shown on the first step of each sub-build when there are several. */
function bagNumbers(steps) {
  const several = new Set(steps.map((s) => s.plate)).size > 1;
  return steps.map((s, i) => (several && (i === 0 || steps[i - 1].plate !== s.plate) ? s.plate + 1 : 0));
}

/** All steps on one A4 portrait page. */
function drawSheet(art, iconsFor, model, texts) {
  const W = 210;
  const H = 297;
  const { canvas, ctx } = newCanvas(W, H);
  const M = 9;
  const steps = art.steps;
  const bags = bagNumbers(steps);
  // Header: name, piece and step count.
  ctx.fillStyle = INK;
  ctx.textBaseline = 'alphabetic';
  fitText(ctx, texts.title, mm(M), mm(M + 9), mm(110), mm(11));
  ctx.font = `600 ${mm(3.6)}px ${BODY}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'right';
  ctx.fillText(`${texts.pieces(model.totalPieces)} · ${texts.steps(steps.length)}`, mm(W - M), mm(M + 8));
  ctx.textAlign = 'left';
  ctx.fillStyle = VIOLET;
  ctx.fillRect(mm(M), mm(M + 12), mm(W - M * 2), mm(0.8));
  let y = M + 15;
  ctx.textBaseline = 'top';
  // The user's own subtitle and dedication, if any.
  for (const [str, color] of [[texts.subtitle, MUTED], [texts.dedication, VIOLET]]) {
    if (!str) continue;
    ctx.fillStyle = color;
    fitText(ctx, str, mm(M), mm(y), mm(W - M * 2), mm(3.8), 600, BODY);
    y += 5.5;
  }
  // Parts list.
  ctx.fillStyle = INK;
  fitText(ctx, texts.partsTitle, mm(M), mm(y), mm(W - M * 2), mm(3.4));
  y += 5;
  const all = iconsFor(null);
  const box = partsBox(ctx, all, mm(M), mm(y), mm(W - M * 2), mm(36), { label: mm(3.4) });
  y += box.h / PX + 4;
  // Steps grid, the finished model in the last cell.
  const cells = steps.length + 1;
  // Tall narrow models with many steps use the page better in four columns.
  const cols = cells <= 4 ? 2 : cells > 12 && model.kind === 'parts' ? 4 : 3;
  const rows = Math.ceil(cells / cols);
  const gap = 3;
  const footer = 6;
  const cw = (W - M * 2 - gap * (cols - 1)) / cols;
  const ch = (H - M - footer - y - gap * (rows - 1)) / rows;
  steps.forEach((step, i) => {
    const cx = M + (i % cols) * (cw + gap);
    const cy = y + Math.floor(i / cols) * (ch + gap);
    drawStep(ctx, art, iconsFor, step, i + 1, bags[i], texts, mm(cx), mm(cy), mm(cw), mm(ch));
  });
  const last = steps.length;
  const fx = M + (last % cols) * (cw + gap);
  const fy = y + Math.floor(last / cols) * (ch + gap);
  roundRect(ctx, mm(fx), mm(fy), mm(cw), mm(ch), mm(2), '#fff6d6', '#e6c35c');
  ctx.fillStyle = INK;
  ctx.textBaseline = 'top';
  fitText(ctx, texts.done, mm(fx + 2), mm(fy + 1.6), mm(cw - 4), mm(5));
  ctx.drawImage(art.final(mm(cw - 4), mm(ch - 10)), mm(fx + 2), mm(fy + 8));
  // Footer.
  ctx.font = `400 ${mm(2.6)}px ${BODY}`;
  ctx.fillStyle = MUTED;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(texts.sheetFooter, mm(M), mm(H - M + 3));
  if (texts.backText) {
    const room = mm(W - M * 2 - 6) - ctx.measureText(texts.sheetFooter).width;
    ctx.fillStyle = INK;
    ctx.textAlign = 'right';
    fitText(ctx, texts.backText, mm(W - M), mm(H - M + 3), room, mm(3), 600, BODY);
    ctx.textAlign = 'left';
  }
  return { canvas, w: W, h: H };
}

/**
 * The folding booklet: an A4 landscape sheet in four tall pages side by side, folded
 * zigzag like an accordion along the dashed lines (no cutting). Folded up, the cover is
 * on top; unfolded, the whole plan reads left to right. Page 1: cover and parts, then
 * the steps, the finished model in the last place.
 */
function drawLeporello(art, iconsFor, model, texts) {
  const W = 297;
  const H = 210;
  const pw = W / 4;
  const { canvas, ctx } = newCanvas(W, H);
  const steps = art.steps;
  const bags = bagNumbers(steps);
  const P = 6; // margin inside each page (also keeps clear of the printer's edge)

  // Page 1: cover with the model, then the parts list.
  ctx.fillStyle = VIOLET;
  ctx.fillRect(0, 0, mm(pw), mm(3));
  ctx.fillStyle = INK;
  ctx.textBaseline = 'top';
  fitText(ctx, texts.title, mm(P), mm(P + 2), mm(pw - P * 2), mm(10));
  ctx.font = `600 ${mm(3.2)}px ${BODY}`;
  ctx.fillStyle = MUTED;
  ctx.fillText(`${texts.pieces(model.totalPieces)} · ${texts.steps(steps.length)}`, mm(P), mm(P + 14));
  // The user's own subtitle and dedication, if any (up to 12 mm each); the picture gets the rest.
  let top = P + 20;
  for (const [str, color] of [[texts.subtitle, MUTED], [texts.dedication, VIOLET]]) {
    if (!str) continue;
    const text = fitNote(ctx, str, mm(pw - P * 2), mm(12), mm(3.2));
    ctx.fillStyle = color;
    text.lines.forEach((line, i) => ctx.fillText(line, mm(P), mm(top) + i * text.size * NOTE_LINE));
    top += text.h / PX + 1;
  }
  ctx.drawImage(art.final(mm(pw - P * 2), mm(P + 98 - top)), mm(P), mm(top));
  ctx.fillStyle = INK;
  fitText(ctx, texts.partsTitle, mm(P), mm(P + 101), mm(pw - P * 2), mm(3.4));
  // The user's back-page text, if any, goes to the bottom of this page.
  const back = texts.backText ? fitNote(ctx, texts.backText, mm(pw - P * 2), mm(9)) : null;
  if (back) {
    ctx.fillStyle = MUTED;
    back.lines.forEach((line, i) => ctx.fillText(line, mm(P), mm(H - P) - back.h + i * back.size * NOTE_LINE));
  }
  partsBox(ctx, iconsFor(null), mm(P), mm(P + 107), mm(pw - P * 2), mm(H - P * 2 - (back ? 118 : 110)), { label: mm(3) });

  // Pages 2–4: the steps in reading order, the finished model last.
  const cells = steps.length + 1;
  const perPage = Math.ceil(cells / 3);
  const gap = 2.5;
  const ch = (H - P * 2 - gap * (perPage - 1)) / perPage;
  for (let i = 0; i < cells; i++) {
    const x = pw * (1 + Math.floor(i / perPage)) + P - 1.5;
    const y = P + (i % perPage) * (ch + gap);
    const w = pw - P * 2 + 3;
    if (i < steps.length) {
      drawStep(ctx, art, iconsFor, steps[i], i + 1, bags[i], texts, mm(x), mm(y), mm(w), mm(ch));
    } else {
      roundRect(ctx, mm(x), mm(y), mm(w), mm(ch), mm(2), '#fff6d6', '#e6c35c');
      ctx.fillStyle = INK;
      ctx.textBaseline = 'top';
      fitText(ctx, texts.done, mm(x + 2), mm(y + 1.6), mm(w - 4), mm(4.6));
      ctx.drawImage(art.final(mm(w - 4), mm(ch - 10)), mm(x + 2), mm(y + 8));
    }
  }

  // Fold lines between the pages, each with a small hint along it halfway down, in the gap
  // between the pages' contents (clear of the printer's edge).
  ctx.strokeStyle = '#aab3bd';
  ctx.lineWidth = mm(0.25);
  ctx.setLineDash([mm(2), mm(2)]);
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    ctx.moveTo(mm(pw * i), 0);
    ctx.lineTo(mm(pw * i), mm(H));
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#8a95a1';
  ctx.font = `600 ${mm(2.2)}px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = ctx.measureText(texts.foldHere).width + mm(2);
  for (let i = 1; i < 4; i++) {
    ctx.save();
    ctx.translate(mm(pw * i), mm(H / 2));
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-label / 2, -mm(1.6), label, mm(3.2));
    ctx.fillStyle = '#8a95a1';
    ctx.fillText(texts.foldHere, 0, mm(0.1));
    ctx.restore();
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  return { canvas, w: W, h: H };
}

/**
 * Build the one-page plan. `layout`: 'sheet' (all steps on one A4 page) or 'zine' (an A4
 * sheet that folds zigzag into a small booklet). `texts`: { partsTitle, done, pieces(n), steps(n),
 * sheetFooter, foldHere, guideHint, turnHint }. `custom`: the user's booklet texts (see customText.js); those that
 * have a place on one page are used, the tips and the extra text page are left out.
 */
export async function buildSheetPdf(model, layout, texts, custom) {
  const page = await renderSheet(model, layout, texts, custom);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: page.w > page.h ? 'landscape' : 'portrait', compress: true });
  doc.addImage(page.canvas.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, page.w, page.h, undefined, 'FAST');
  return doc;
}

/** The page as a canvas with its size in mm: { canvas, w, h }. */
export async function renderSheet(model, layout, baseTexts, custom) {
  const texts = onePageTexts(model, baseTexts, custom);
  const written = [texts.title, texts.subtitle, texts.dedication, texts.partsTitle, texts.done, texts.backText, texts.sheetFooter, texts.foldHere, texts.guideHint, texts.turnHint, ...Object.values(texts.stepNotes)];
  await loadFonts(`0123456789 ${texts.pieces(5)} ${texts.steps(5)} ${written.join(' ')}`);
  const art = await artFor(model);
  const iconCache = new Map();
  const icon = (item) => {
    const key = `${item.kind}:${item.shape ?? ''}:${item.dims}:${item.color}`;
    if (!iconCache.has(key)) iconCache.set(key, art.icon(item, mm(2.4)));
    return iconCache.get(key);
  };
  /** Icons with counts for some pieces, or (null) for the whole parts list. */
  const iconsFor = (pieces) => {
    const items = pieces ? countPieces(pieces) : model.inventory;
    return items.map((item) => ({ canvas: icon(item), count: item.count }));
  };
  return layout === 'zine' ? drawLeporello(art, iconsFor, model, texts) : drawSheet(art, iconsFor, model, texts);
}

export function sheetFileName(model, layout) {
  return `${model.id}-${layout === 'zine' ? 'skladacka' : 'plan'}-a4.pdf`;
}
