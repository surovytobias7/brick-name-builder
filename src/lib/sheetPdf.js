// One-sheet building plans for the ready-made designs, as a PDF of a single A4 page:
//   'sheet'  every step on one A4 portrait page, in a grid, with the parts list on top;
//   'zine'   an A4 landscape page that folds into a little 8-page booklet (fold in half,
//            cut the middle, fold up): cover, parts, the steps, the finished model.
// Pages are drawn on a canvas (renders, texts and all) and placed as one image.
// Browser only; loaded on demand.
import { jsPDF } from 'jspdf';
import { renderBoxes, piecesToBoxes, baseplateBoxes, pieceBox } from './isoRender.js';
import { buildSteps } from './steps.js';
import { COLOR_ORDER } from './layout.js';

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

/** Steps and pictures of a model, whether it is made of bricks on a base or of special pieces. */
async function artFor(model) {
  if (model.kind === 'parts') {
    const art = await import('../designs/partsArt.js');
    return {
      steps: model.steps,
      step: (step, w, h) => art.renderParts(step.done, { width: w, height: h, pad: mm(1.5), frame: step.frame }),
      final: (w, h) => art.renderParts(model.parts, { width: w, height: h, pad: mm(1.5) }),
      icon: (item, perStud) => art.renderPartIcon(item, perStud * 1.5),
    };
  }
  const scene = (pi, pieces) => [...baseplateBoxes(model.plates[pi]), ...piecesToBoxes(pieces, model.bp.h)];
  return {
    steps: buildSteps(model),
    step: (step, w, h) => renderBoxes(scene(step.plate, step.done), { width: w, height: h, pad: mm(1.5), frame: scene(step.plate, model.plates[step.plate].pieces) }),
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

/** One numbered step: number, parts box, picture; a bag tag where a sub-build starts. */
function drawStep(ctx, art, iconsFor, step, n, bag, x, y, w, h, { background = true } = {}) {
  if (background) roundRect(ctx, x, y, w, h, mm(2), STEP_BG, LINE);
  const pad = mm(1.6);
  const numSize = Math.min(mm(8), h * 0.2);
  ctx.fillStyle = INK;
  ctx.font = `700 ${numSize}px ${DISPLAY}`;
  ctx.textBaseline = 'top';
  ctx.fillText(String(n), x + pad, y + pad);
  const numW = ctx.measureText(String(n)).width;
  let top = y + pad + numSize;
  const icons = iconsFor(step.current);
  if (icons.length) {
    const boxX = x + pad + numW + mm(1.8);
    const box = partsBox(ctx, icons, boxX, y + pad, x + w - pad - boxX - (bag ? mm(7) : 0), h * 0.36);
    top = Math.max(top, y + pad + box.h);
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
  const iw = Math.round(w - pad * 2);
  const ih = Math.round(y + h - pad - top - mm(0.5));
  if (iw > 4 && ih > 4) ctx.drawImage(art.step(step, iw, ih), x + pad, top + mm(0.5));
}

/** Text that shrinks to fit `maxW`. */
function fitText(ctx, str, x, y, maxW, size, weight = 700, family = DISPLAY) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 8 && ctx.measureText(str).width > maxW) ctx.font = `${weight} ${(s -= 2)}px ${family}`;
  ctx.fillText(str, x, y);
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

async function loadFonts() {
  if (!document.fonts?.load) return;
  await Promise.all([`700 20px ${DISPLAY}`, `700 20px ${BODY}`, `400 20px ${BODY}`].map((f) => document.fonts.load(f).catch(() => null)));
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
  fitText(ctx, model.label, mm(M), mm(M + 9), mm(110), mm(11));
  ctx.font = `600 ${mm(3.6)}px ${BODY}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'right';
  ctx.fillText(`${texts.pieces(model.totalPieces)} · ${texts.steps(steps.length)}`, mm(W - M), mm(M + 8));
  ctx.textAlign = 'left';
  ctx.fillStyle = VIOLET;
  ctx.fillRect(mm(M), mm(M + 12), mm(W - M * 2), mm(0.8));
  // Parts list.
  let y = M + 15;
  ctx.fillStyle = INK;
  ctx.font = `700 ${mm(3.4)}px ${DISPLAY}`;
  ctx.textBaseline = 'top';
  ctx.fillText(texts.partsTitle, mm(M), mm(y));
  y += 5;
  const all = iconsFor(null);
  const box = partsBox(ctx, all, mm(M), mm(y), mm(W - M * 2), mm(36), { label: mm(3.4) });
  y += box.h / PX + 4;
  // Steps grid, the finished model in the last cell.
  const cells = steps.length + 1;
  const cols = cells <= 4 ? 2 : 3;
  const rows = Math.ceil(cells / cols);
  const gap = 3;
  const footer = 6;
  const cw = (W - M * 2 - gap * (cols - 1)) / cols;
  const ch = (H - M - footer - y - gap * (rows - 1)) / rows;
  steps.forEach((step, i) => {
    const cx = M + (i % cols) * (cw + gap);
    const cy = y + Math.floor(i / cols) * (ch + gap);
    drawStep(ctx, art, iconsFor, step, i + 1, bags[i], mm(cx), mm(cy), mm(cw), mm(ch));
  });
  const last = steps.length;
  const fx = M + (last % cols) * (cw + gap);
  const fy = y + Math.floor(last / cols) * (ch + gap);
  roundRect(ctx, mm(fx), mm(fy), mm(cw), mm(ch), mm(2), '#fff6d6', '#e6c35c');
  ctx.fillStyle = INK;
  ctx.font = `700 ${mm(5)}px ${DISPLAY}`;
  ctx.textBaseline = 'top';
  ctx.fillText(texts.done, mm(fx + 2), mm(fy + 1.6));
  ctx.drawImage(art.final(mm(cw - 4), mm(ch - 10)), mm(fx + 2), mm(fy + 8));
  // Footer.
  ctx.font = `400 ${mm(2.6)}px ${BODY}`;
  ctx.fillStyle = MUTED;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(texts.sheetFooter, mm(M), mm(H - M + 3));
  return { canvas, w: W, h: H };
}

/** Split `n` steps over `panels` pages as evenly as possible, earlier pages taking the extra. */
function spread(n, panels) {
  const out = [];
  let start = 0;
  for (let p = 0; p < panels; p++) {
    const size = Math.floor(n / panels) + (p < n % panels ? 1 : 0);
    out.push([start, start + size]);
    start += size;
  }
  return out;
}

/** The folding booklet: eight A7 pages on one A4 landscape sheet. */
function drawZine(art, iconsFor, model, texts) {
  const W = 297;
  const H = 210;
  const pw = W / 4;
  const ph = H / 2;
  const { canvas, ctx } = newCanvas(W, H);
  const steps = art.steps;
  const bags = bagNumbers(steps);
  const chunks = spread(steps.length, 5);
  const P = 5; // margin inside each page (also keeps clear of the printer's edge)

  const page = (draw) => {
    const p = newCanvas(pw, ph);
    draw(p.ctx);
    return p.canvas;
  };
  const title = (c, str, y, size) => {
    c.fillStyle = INK;
    c.textBaseline = 'top';
    fitText(c, str, mm(P), mm(y), mm(pw - P * 2), mm(size));
  };
  const pageNo = (c, n) => {
    c.fillStyle = MUTED;
    c.font = `600 ${mm(2.6)}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(String(n), mm(pw / 2), mm(ph - 2.5));
    c.textAlign = 'left';
  };

  const pages = {};
  pages[1] = page((c) => {
    c.fillStyle = VIOLET;
    c.fillRect(0, 0, mm(pw), mm(3));
    title(c, model.label, P + 2, 10);
    c.font = `600 ${mm(3.4)}px ${BODY}`;
    c.fillStyle = MUTED;
    c.fillText(`${texts.pieces(model.totalPieces)} · ${texts.steps(steps.length)}`, mm(P), mm(P + 15));
    c.drawImage(art.final(mm(pw - P * 2), mm(ph - P * 2 - 30)), mm(P), mm(P + 22));
  });
  pages[2] = page((c) => {
    title(c, texts.partsTitle, P, 5);
    partsBox(c, iconsFor(null), mm(P), mm(P + 8), mm(pw - P * 2), mm(ph - P * 2 - 14), { label: mm(3) });
    pageNo(c, 2);
  });
  chunks.forEach(([a, b], k) => {
    const n = k + 3;
    pages[n] = page((c) => {
      const count = b - a;
      const gap = 2.5;
      const sh = (ph - P * 2 - 4 - gap * (count - 1)) / Math.max(count, 1);
      for (let i = a; i < b; i++) {
        const y = P + (i - a) * (sh + gap);
        drawStep(c, art, iconsFor, steps[i], i + 1, bags[i], mm(P - 1.5), mm(y), mm(pw - P * 2 + 3), mm(sh));
      }
      pageNo(c, n);
    });
  });
  pages[8] = page((c) => {
    c.fillStyle = '#fff6d6';
    c.fillRect(0, 0, mm(pw), mm(ph));
    title(c, texts.done, P, 8);
    c.drawImage(art.final(mm(pw - P * 2), mm(ph - P * 2 - 34)), mm(P), mm(P + 12));
    c.fillStyle = MUTED;
    c.font = `400 ${mm(2.5)}px ${BODY}`;
    c.textBaseline = 'top';
    const words = texts.zineHowTo.split(' ');
    let line = '';
    let y = ph - P - 18;
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (c.measureText(next).width > mm(pw - P * 2)) {
        c.fillText(line, mm(P), mm(y));
        y += 3.3;
        line = word;
      } else line = next;
    }
    if (line) c.fillText(line, mm(P), mm(y));
  });

  // Standard one-sheet booklet imposition: the top row is upside down.
  const top = [6, 5, 4, 3];
  const bottom = [7, 8, 1, 2];
  top.forEach((n, i) => {
    ctx.save();
    ctx.translate(mm(pw * (i + 1)), mm(ph));
    ctx.rotate(Math.PI);
    ctx.drawImage(pages[n], 0, 0);
    ctx.restore();
  });
  bottom.forEach((n, i) => ctx.drawImage(pages[n], mm(pw * i), mm(ph)));

  // Fold lines (dashed) and the one cut, along the middle of the centre two pages.
  ctx.strokeStyle = '#aab3bd';
  ctx.lineWidth = mm(0.25);
  ctx.setLineDash([mm(2), mm(2)]);
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    ctx.moveTo(mm(pw * i), 0);
    ctx.lineTo(mm(pw * i), mm(H));
  }
  ctx.moveTo(0, mm(ph));
  ctx.lineTo(mm(pw), mm(ph));
  ctx.moveTo(mm(pw * 3), mm(ph));
  ctx.lineTo(mm(W), mm(ph));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#d0342c';
  ctx.lineWidth = mm(0.45);
  ctx.beginPath();
  ctx.moveTo(mm(pw), mm(ph));
  ctx.lineTo(mm(pw * 3), mm(ph));
  ctx.stroke();
  ctx.fillStyle = '#d0342c';
  ctx.font = `700 ${mm(2.6)}px ${BODY}`;
  ctx.textBaseline = 'bottom';
  ctx.fillText(`✂ ${texts.cutHere}`, mm(pw + 2), mm(ph - 0.6));
  return { canvas, w: W, h: H };
}

/**
 * Build the one-page plan. `layout`: 'sheet' (all steps on one A4 page) or 'zine' (an A4
 * sheet that folds into a small booklet). `texts`: { partsTitle, done, pieces(n), steps(n),
 * sheetFooter, zineHowTo, cutHere }.
 */
export async function buildSheetPdf(model, layout, texts) {
  const page = await renderSheet(model, layout, texts);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: page.w > page.h ? 'landscape' : 'portrait', compress: true });
  doc.addImage(page.canvas.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, page.w, page.h, undefined, 'FAST');
  return doc;
}

/** The page as a canvas with its size in mm: { canvas, w, h }. */
export async function renderSheet(model, layout, texts) {
  await loadFonts();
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
  return layout === 'zine' ? drawZine(art, iconsFor, model, texts) : drawSheet(art, iconsFor, model, texts);
}

export function sheetFileName(model, layout) {
  return `${model.id}-${layout === 'zine' ? 'skladacka' : 'plan'}-a4.pdf`;
}
