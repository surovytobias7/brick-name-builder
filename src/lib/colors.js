// Colouring of a laid-out name. Two independent ways:
// - "design": a colour style (classic, random, stripes, per letter) over a palette;
// - "stock": the bricks the user owns (count per piece type and colour).
import { COLORS, COLOR_CYCLE, dimsKey, finalize } from './layout.js';

/** Colours a user can choose (everything except the "missing" marker). */
export const BRICK_COLORS = Object.keys(COLORS).filter((c) => c !== 'any');
export const COLOR_MODES = ['design', 'stock'];
export const STYLES = ['classic', 'random', 'layers', 'letters'];
export const DEFAULT_PALETTE = COLOR_CYCLE;

/** Piece type without colour, e.g. "brick:2x4". */
export const typeKey = (p) => `${p.kind}:${dimsKey(p)}`;

/** Small seeded random generator (mulberry32), so a shuffle can be shared by URL. */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rectangle of a piece in the view plane: x along the row, v down the letter. */
function rect(p) {
  return p.kind === 'brick' ? { x0: p.x, x1: p.x + p.w, v0: -p.z - 1, v1: -p.z } : { x0: p.x, x1: p.x + p.w, v0: p.y, v1: p.y + p.h };
}

/** For every piece, the indices of the pieces it touches edge to edge. */
function neighbours(pieces) {
  const r = pieces.map(rect);
  const out = pieces.map(() => []);
  for (let i = 0; i < r.length; i++) {
    for (let j = i + 1; j < r.length; j++) {
      const a = r[i];
      const b = r[j];
      const overlapX = a.x0 < b.x1 && b.x0 < a.x1;
      const overlapV = a.v0 < b.v1 && b.v0 < a.v1;
      const nextX = a.x1 === b.x0 || b.x1 === a.x0;
      const nextV = a.v1 === b.v0 || b.v1 === a.v0;
      if ((overlapV && nextX) || (overlapX && nextV)) {
        out[i].push(j);
        out[j].push(i);
      }
    }
  }
  return out;
}

/** Top to bottom, letter by letter, left to right: the order colours are handed out. */
function buildOrder(pieces) {
  return pieces
    .map((p, i) => i)
    .sort((a, b) => pieces[a].letter - pieces[b].letter || pieces[a].row - pieces[b].row || pieces[a].x - pieces[b].x);
}

function designColors(pieces, { style, palette, seed }) {
  const pal = palette.length ? palette : DEFAULT_PALETTE;
  const n = pal.length;
  if (style === 'letters') return pieces.map((p) => pal[p.letter % n]);
  if (style === 'layers') return pieces.map((p) => pal[p.row % n]);
  if (style === 'random') {
    const rnd = random(seed);
    const near = neighbours(pieces);
    const out = new Array(pieces.length);
    for (const i of buildOrder(pieces)) {
      const taken = new Set(near[i].map((j) => out[j]).filter(Boolean));
      const free = pal.filter((c) => !taken.has(c));
      const from = free.length ? free : pal;
      out[i] = from[Math.floor(rnd() * from.length)];
    }
    return out;
  }
  return pieces.map((p) => pal[(p.letter + p.row + p.run) % n]);
}

/**
 * Hand out the user's own bricks: each piece gets a colour of its type that is
 * still in stock, preferring one its neighbours don't have, then the colour with
 * the most bricks left. Pieces left over get "any" (still to be found).
 */
function stockColors(pieces, stock) {
  const left = {};
  for (const [type, counts] of Object.entries(stock ?? {})) left[type] = { ...counts };
  const near = neighbours(pieces);
  const out = new Array(pieces.length);
  for (const i of buildOrder(pieces)) {
    const have = left[typeKey(pieces[i])] ?? {};
    const options = BRICK_COLORS.filter((c) => (have[c] ?? 0) > 0);
    if (!options.length) {
      out[i] = 'any';
      continue;
    }
    const taken = new Set(near[i].map((j) => out[j]));
    options.sort((a, b) => taken.has(a) - taken.has(b) || have[b] - have[a]);
    out[i] = options[0];
    have[out[i]] -= 1;
  }
  return out;
}

/** Piece types the model needs (colour ignored), largest count first within size order. */
export function pieceTypes(model) {
  const map = new Map();
  for (const p of model.plates.flatMap((pl) => pl.pieces)) {
    const key = typeKey(p);
    const item = map.get(key) ?? { key, kind: p.kind, dims: dimsKey(p), count: 0 };
    item.count += 1;
    map.set(key, item);
  }
  const area = (d) => d.split('x').reduce((a, b) => a * Number(b), 1);
  return [...map.values()].sort((a, b) => area(a.dims) - area(b.dims) || a.dims.localeCompare(b.dims));
}

/** True when the scheme gives exactly the built-in classic colours (nothing to do). */
function isDefault(scheme) {
  return (
    scheme.mode !== 'stock' &&
    (scheme.style ?? 'classic') === 'classic' &&
    (scheme.palette ?? DEFAULT_PALETTE).join() === DEFAULT_PALETTE.join()
  );
}

/**
 * Recolour a model from `layoutName`.
 * scheme: { mode: 'design', style, palette, seed } or { mode: 'stock', stock }.
 */
export function applyColors(model, scheme) {
  if (!scheme || isDefault(scheme) || !model.fits) return model;
  const all = model.plates.flatMap((pl) => pl.pieces);
  const colors = scheme.mode === 'stock' ? stockColors(all, scheme.stock) : designColors(all, { style: 'classic', palette: DEFAULT_PALETTE, seed: 1, ...scheme });
  const swap = new Map(all.map((p, i) => [p, { ...p, color: colors[i] }]));
  return finalize({
    ...model,
    plates: model.plates.map((pl) => ({ ...pl, pieces: pl.pieces.map((p) => swap.get(p)) })),
    letters: model.letters.map((l) => ({ ...l, pieces: l.pieces.map((p) => swap.get(p)) })),
  });
}
