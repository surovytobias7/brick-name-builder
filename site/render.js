// Server-side renderers for the static pages: flat mosaic markup and an
// isometric SVG for standing letters. Both reuse the app's layout engine.
import { COLORS } from '../src/lib/layout.js';

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Flat mosaic: same markup/classes the app renders, as static HTML. */
export function flatShowcase(model, caption, studPx = 10) {
  const plates = model.plates
    .map(
      (plate) =>
        `<div class="seo-lego-baseplate" style="width:${plate.w * studPx}px;height:${plate.h * studPx}px;--stud-px:${studPx}px" role="img" aria-label="${esc(model.name)}">${plate.pieces
          .map(
            (p) =>
              `<span class="seo-lego-plate" style="left:${p.x * studPx}px;top:${p.y * studPx}px;width:${p.w * studPx}px;height:${p.h * studPx}px;background-color:${COLORS[p.color]}"></span>`,
          )
          .join('')}</div>`,
    )
    .join('');
  return `<figure class="seo-lego-showcase"><div class="seo-lego-showcase__row">${plates}</div>${
    caption ? `<figcaption class="seo-lego-showcase__caption">${esc(caption)}</figcaption>` : ''
  }</figure>`;
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/**
 * Cabinet-projection SVG of standing letters: depth recedes up and to the right,
 * so the front, top and right faces are visible. Painter's order back-to-front.
 */
export function volumeSvg(model, label) {
  const U = 12; // px per stud
  const BH = U * 1.2; // brick height
  const PH = U * 0.4; // baseplate thickness
  const KX = 0.55;
  const KY = 0.38;
  const GAP = 2;
  const depth = model.bp.h;
  const totalW = model.plates.reduce((n, p) => n + p.w, 0) + (model.plates.length - 1) * GAP;
  const plateX = (pi) => model.plates.slice(0, pi).reduce((n, p) => n + p.w + GAP, 0);
  const P = (x, h, d) => [x * U + d * U * KX, -h - d * U * KY];
  const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const shapes = [];

  const box = (x, w, h0, h1, d0, d1, color, stroke = 'rgba(0,0,0,.35)') => {
    const front = [P(x, h0, d0), P(x + w, h0, d0), P(x + w, h1, d0), P(x, h1, d0)];
    const top = [P(x, h1, d0), P(x + w, h1, d0), P(x + w, h1, d1), P(x, h1, d1)];
    const side = [P(x + w, h0, d0), P(x + w, h0, d1), P(x + w, h1, d1), P(x + w, h1, d0)];
    shapes.push(
      `<polygon points="${pts(side)}" fill="${shade(color, 0.72)}" stroke="${stroke}" stroke-width=".6"/>`,
      `<polygon points="${pts(front)}" fill="${shade(color, 0.9)}" stroke="${stroke}" stroke-width=".6"/>`,
      `<polygon points="${pts(top)}" fill="${shade(color, 1.08)}" stroke="${stroke}" stroke-width=".6"/>`,
    );
  };
  const stud = (x, h, d, color) => {
    const [cx, cy] = P(x + 0.5, h, d + 0.5);
    const rx = U * 0.32;
    const ry = U * 0.2;
    const sh = U * 0.18;
    shapes.push(
      `<path d="M${(cx - rx).toFixed(1)},${cy.toFixed(1)} v${(-sh).toFixed(1)} a${rx},${ry} 0 0 0 ${2 * rx},0 v${sh.toFixed(1)} a${rx},${ry} 0 0 1 ${-2 * rx},0z" fill="${shade(color, 0.8)}"/>`,
      `<ellipse cx="${cx.toFixed(1)}" cy="${(cy - sh).toFixed(1)}" rx="${rx}" ry="${ry}" fill="${shade(color, 1.15)}"/>`,
    );
  };

  model.plates.forEach((plate, pi) => {
    const ox = plateX(pi);
    const segW = plate.w / (plate.segments ?? 1);
    for (let s = 0; s < (plate.segments ?? 1); s++) box(ox + s * segW, segW, 0, PH, 0, depth, '#a3a8b4', 'rgba(0,0,0,.25)');
    for (let d = depth - 1; d >= 0; d--) for (let x = 0; x < plate.w; x++) stud(ox + x, PH, d, '#a3a8b4');
  });
  // Back rows first, then bottom layers, then left to right.
  const bricks = model.plates
    .flatMap((plate, pi) => plate.pieces.map((b) => ({ ...b, ox: plateX(pi), d0: depth - b.y - b.h })))
    .sort((a, b) => b.d0 - a.d0 || a.z - b.z || a.ox + a.x - (b.ox + b.x));
  for (const b of bricks) {
    const h0 = PH + b.z * BH;
    const h1 = h0 + BH;
    box(b.ox + b.x, b.w, h0, h1, b.d0, b.d0 + b.h, COLORS[b.color]);
    for (let d = b.h - 1; d >= 0; d--) for (let x = 0; x < b.w; x++) stud(b.ox + b.x + x, h1, b.d0 + d, COLORS[b.color]);
  }

  const maxH = PH + (model.layers ?? 7) * BH + U * 0.4;
  const minX = -U;
  const maxX = totalW * U + depth * U * KX + U;
  const minY = -maxH - depth * U * KY - U;
  const maxY = U;
  return `<svg class="seo-lego-volume" xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" role="img" aria-label="${esc(label)}">${shapes.join('')}</svg>`;
}

export function volumeShowcase(model, caption) {
  return `<figure class="seo-lego-showcase seo-lego-showcase--volume">${volumeSvg(model, caption)}<figcaption class="seo-lego-showcase__caption">${esc(caption)}</figcaption></figure>`;
}
