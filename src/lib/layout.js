// Pure layout engine shared by the React app, the PDF builder and the static
// page generator. Units are studs (1 stud = 8 mm) and brick layers (9.6 mm).
import { glyphFor, GLYPH_ROWS, BLANK_COLS, WIDE_BLANK_COLS, SPACE_COLS, normalizeName } from './font.js';

/** Brick colours the user can pick from (classic brick shades), in display order. */
export const COLORS = {
  red: '#c91a09',
  green: '#237841',
  blue: '#0055bf',
  yellow: '#f2cd37',
  orange: '#fe8a18',
  lime: '#bbe90b',
  azure: '#36aebf',
  darkblue: '#0a3463',
  purple: '#8e5597',
  pink: '#e4adc8',
  white: '#f4f4f4',
  lightgrey: '#a0a5a9',
  darkgrey: '#6c6e68',
  black: '#1b2a34',
  tan: '#e4cd9e',
  brown: '#582a12',
  // "My bricks" mode: a piece the user has no brick for yet.
  any: '#d6d0ee',
};
/** Sort order of colours in piece lists. */
export const COLOR_ORDER = Object.keys(COLORS);
/** Fixed colour cycle: the same name always produces the same build. */
export const COLOR_CYCLE = ['red', 'green', 'blue', 'yellow'];

export const SIZES = ['s', 'm', 'l'];
export const VIEWS = ['flat', 'volume'];
/** Real baseplates (key = depth x width in studs) with their design IDs. */
export const BASEPLATES = {
  '16x16': { w: 16, h: 16, part: '3867' },
  '16x32': { w: 32, h: 16, part: '3857' },
  '32x32': { w: 32, h: 32, part: '3811' },
  '48x48': { w: 48, h: 48, part: '4186' },
};
/** Order tried by the "auto" baseplate choice (smallest first). */
export const STANDARD_PLATES = ['16x16', '16x32', '32x32', '48x48'];
/** Limits for a custom baseplate, in studs. */
export const PLATE_MIN = 8;
export const PLATE_MAX = 96;

export const STUD_CM = 0.8;
export const PLATE_CM = 0.32;
export const BRICK_CM = 0.96;

/** Flat mosaic: studs per font cell. */
const FLAT_SCALE = { s: 1, m: 2, l: 3 };
/** Plate strips used to fill one font row at each scale (heights in studs). */
const FLAT_STRIPS = { 1: [1], 2: [2], 3: [2, 1] };
/** Plate lengths sold loose, per strip height. */
const FLAT_LENGTHS = { 1: [8, 6, 4, 3, 2, 1], 2: [10, 8, 6, 4, 3, 2, 1] };

/**
 * Standing letters: studs per font column, brick layers per font row and whether the
 * 7-column wide alphabet is used. S = 5×7, M = 7×7, L = 14 studs × 14 layers.
 */
const VOLUME_SCALE = { s: { x: 1, y: 1, wide: false }, m: { x: 1, y: 1, wide: true }, l: { x: 2, y: 2, wide: true } };
/** 2xN bricks available for the walls (2x5, 2x7, 2x9 do not exist). */
const BRICK_LENGTHS = [10, 8, 6, 4, 3, 2, 1];
const VOLUME_DEPTH = 2;

const GAP = 1; // studs between letters and between lines

export const PART_NUMBERS = {
  plate: { '1x1': '3024', '1x2': '3023', '1x3': '3623', '1x4': '3710', '1x6': '3666', '1x8': '3460', '2x2': '3022', '2x3': '3021', '2x4': '3020', '2x6': '3795', '2x8': '3034', '2x10': '3832' },
  brick: { '1x2': '3004', '2x2': '3003', '2x3': '3002', '2x4': '3001', '2x6': '2456', '2x8': '3007', '2x10': '3006' },
};

/** Split a run into the fewest standard pieces (ties: prefer longer first piece). */
export function splitRun(length, lengths) {
  const best = new Array(length + 1).fill(null);
  best[0] = [];
  for (let n = 1; n <= length; n++) {
    for (const l of lengths) {
      if (l <= n && best[n - l] && (!best[n] || best[n - l].length + 1 < best[n].length)) {
        best[n] = [l, ...best[n - l]];
      }
    }
  }
  return [...(best[length] ?? [])].sort((a, b) => b - a);
}

function runsOf(row) {
  const runs = [];
  let start = -1;
  for (let i = 0; i <= row.length; i++) {
    const on = row[i] === '#';
    if (on && start < 0) start = i;
    if (!on && start >= 0) {
      runs.push({ start, len: i - start });
      start = -1;
    }
  }
  return runs;
}

function tokenize(name, tall, wide = false) {
  return [...normalizeName(name)].map((char, index) => {
    if (char === ' ') return { char, index, glyph: null, cols: SPACE_COLS, space: true };
    const glyph = glyphFor(char, tall, wide);
    return { char, index, glyph, cols: glyph ? glyph[0].length : wide ? WIDE_BLANK_COLS : BLANK_COLS, space: false };
  });
}

function colorAt(letterIndex, row, run) {
  return COLOR_CYCLE[(letterIndex + row + run) % COLOR_CYCLE.length];
}

/**
 * Resolve a baseplate key ("HxW" = depth x width in studs) into its size and
 * part number. Any "HxW" within MIN..MAX studs is accepted (custom baseplate).
 */
export function plateSpec(key) {
  const m = /^(\d{1,3})x(\d{1,3})$/.exec(String(key ?? ''));
  if (!m) return null;
  const h = Number(m[1]);
  const w = Number(m[2]);
  if (h < PLATE_MIN || w < PLATE_MIN || h > PLATE_MAX || w > PLATE_MAX) return null;
  return { key: `${h}x${w}`, w, h, part: BASEPLATES[`${h}x${w}`]?.part ?? '', standard: Boolean(BASEPLATES[`${h}x${w}`]) };
}

/**
 * Place a row of tokens side by side with a 1-stud gap; returns each token's x
 * (relative to the row start) and the total row width. Leading/trailing and
 * repeated spaces are dropped.
 */
function rowOf(tokens, widthOf) {
  const kept = tokens.filter((t, i, all) => !(t.space && (i === 0 || all[i - 1].space)));
  while (kept.length && kept[kept.length - 1].space) kept.pop();
  let x = 0;
  for (const t of kept) {
    t.x = x;
    x += widthOf(t) + GAP;
  }
  return { row: kept, width: Math.max(0, x - GAP) };
}

/**
 * Where the row starts on the baseplate. A short name is centred; a long one
 * spreads towards both edges. `footLeft`/`footRight` bound the part that must
 * stand on the plate: the whole row in 2D, only the bottom layer in 3D, where
 * the upper parts of the first and last letters may overhang the edges.
 */
function rowStart(plateW, rowWidth, footLeft, footRight) {
  const centred = Math.floor((plateW - rowWidth) / 2);
  return Math.min(Math.max(centred, -footLeft), plateW - footRight);
}

/** Flat mosaic: the whole name in ONE line on ONE baseplate, every plate on the baseplate. */
export function layoutFlat(name, size = 'm', baseplate = '16x32') {
  const s = FLAT_SCALE[size] ?? 2;
  const bp = plateSpec(baseplate) ?? plateSpec('16x32');
  const lineH = GLYPH_ROWS * s;
  const { row, width } = rowOf(tokenize(name, false), (t) => t.cols * s);
  const need = { w: width, h: lineH };
  const fits = width <= bp.w && lineH <= bp.h;

  const plate = { w: bp.w, h: bp.h, pieces: [] };
  const letters = [];
  if (fits) {
    const x0 = rowStart(bp.w, width, 0, width);
    const y0 = Math.floor((bp.h - lineH) / 2);
    let letterNo = 0;
    for (const t of row) {
      if (t.space) continue;
      const pieces = [];
      if (t.glyph) {
        t.glyph.forEach((glyphRow, r) => {
          runsOf(glyphRow).forEach((run, ri) => {
            const color = colorAt(letterNo, r, ri);
            let y = y0 + r * s;
            for (const stripH of FLAT_STRIPS[s]) {
              let x = x0 + t.x + run.start * s;
              for (const len of splitRun(run.len * s, FLAT_LENGTHS[stripH])) {
                pieces.push({ kind: 'plate', x, y, w: len, h: stripH, color, letter: letters.length, row: r, run: ri });
                x += len;
              }
              y += stripH;
            }
          });
        });
      }
      plate.pieces.push(...pieces);
      letters.push({ char: t.char, supported: Boolean(t.glyph), plate: 0, pieces });
      letterNo += 1;
    }
  }
  return finalize({ view: 'flat', size, baseplate: bp.key, name: normalizeName(name), plates: [plate], letters, bp, fits, need });
}

/**
 * Bricks for one standing letter, bottom layer first (x relative to the letter).
 * Each run of a layer is split so that every brick covers a stud that has a brick
 * directly below or above it (otherwise it would hang in the air), and so that its
 * joints do not line up with the joints of the layer below (brick bond).
 */
function letterBricks(glyph, sc, rows, layers) {
  const width = glyph[0].length * sc.x;
  const filled = (layer, x) => {
    if (layer < 0 || layer >= layers || x < 0 || x >= width) return false;
    return glyph[rows - 1 - Math.floor(layer / sc.y)][Math.floor(x / sc.x)] === '#';
  };
  const out = [];
  let seamsBelow = new Set();
  for (let z = 0; z < layers; z++) {
    const seams = new Set();
    runsOf(glyph[rows - 1 - Math.floor(z / sc.y)]).forEach((run, ri) => {
      const a = run.start * sc.x;
      const len = run.len * sc.x;
      // The bottom layer stands on the baseplate; above it a brick needs a brick under or over it.
      const anchored = (x) => z === 0 || filled(z - 1, x) || filled(z + 1, x);
      // best[i] = cheapest split of the first i studs: unsupported bricks cost most, then joints
      // that repeat the layer below, then the number of bricks.
      const best = new Array(len + 1).fill(null);
      best[0] = { cost: 0, parts: [] };
      for (let i = 0; i < len; i++) {
        if (!best[i]) continue;
        for (const l of BRICK_LENGTHS) {
          const j = i + l;
          if (j > len) continue;
          let supported = false;
          for (let x = a + i; x < a + j && !supported; x++) supported = anchored(x);
          const seamClash = j < len && seamsBelow.has(a + j);
          const cost = best[i].cost + (supported ? 0 : 1000) + (seamClash ? 10 : 0) + 1;
          if (!best[j] || cost < best[j].cost) best[j] = { cost, parts: [...best[i].parts, l] };
        }
      }
      let x = a;
      for (const l of best[len].parts) {
        out.push({ x, z, w: l, run: ri });
        x += l;
        if (x < a + len) seams.add(x);
      }
    });
    seamsBelow = seams;
  }
  return out;
}

/**
 * Standing letters: 2-stud-deep walls of 2xN bricks with staggered joints, in ONE
 * row side by side on ONE baseplate. Only the bottom layer has to be on the plate:
 * the tops of the first and last letters (e.g. the bar of a T) may overhang the edges.
 */
export function layoutVolume(name, size = 'm', baseplate = '16x32') {
  const sc = VOLUME_SCALE[size] ?? VOLUME_SCALE.m;
  const bp = plateSpec(baseplate) ?? plateSpec('16x32');
  const rows = GLYPH_ROWS + 2;
  const layers = rows * sc.y;
  const widthOf = (t) => t.cols * sc.x;
  const { row, width } = rowOf(tokenize(name, true, sc.wide), widthOf);

  // Footprint of the bottom layer: from the first to the last brick touching the baseplate.
  let footLeft = Infinity;
  let footRight = -Infinity;
  for (const t of row) {
    if (!t.glyph) continue;
    for (const run of runsOf(t.glyph[rows - 1])) {
      footLeft = Math.min(footLeft, t.x + run.start * sc.x);
      footRight = Math.max(footRight, t.x + (run.start + run.len) * sc.x);
    }
  }
  const hasBricks = footRight > footLeft;
  const footprint = hasBricks ? footRight - footLeft : 0;
  const need = { w: footprint, h: VOLUME_DEPTH, row: width };
  const fits = footprint <= bp.w && VOLUME_DEPTH <= bp.h;

  const plate = { w: bp.w, h: bp.h, pieces: [] };
  const letters = [];
  if (fits) {
    const x0 = hasBricks ? rowStart(bp.w, width, footLeft, footRight) : Math.floor((bp.w - width) / 2);
    const z0 = Math.floor((bp.h - VOLUME_DEPTH) / 2);
    let letterNo = 0;
    for (const t of row) {
      if (t.space) continue;
      const pieces = [];
      if (t.glyph) {
        for (const b of letterBricks(t.glyph, sc, rows, layers)) {
          pieces.push({ kind: 'brick', x: x0 + t.x + b.x, y: z0, z: b.z, w: b.w, h: VOLUME_DEPTH, color: colorAt(letterNo, b.z, b.run), letter: letters.length, row: layers - 1 - b.z, run: b.run });
        }
      }
      plate.pieces.push(...pieces);
      letters.push({ char: t.char, supported: Boolean(t.glyph), plate: 0, pieces });
      letterNo += 1;
    }
  }
  return finalize({ view: 'volume', size, baseplate: bp.key, name: normalizeName(name), plates: [plate], letters, bp, layers, fits, need });
}

const layoutFor = (name, view, size, plate) => (view === 'volume' ? layoutVolume(name, size, plate) : layoutFlat(name, size, plate));

/** Letter sizes from largest to smallest, as tried by size "auto". */
const SIZES_DESC = ['l', 'm', 's'];

function withSize(name, view, size, plate) {
  if (size !== 'auto') return { ...layoutFor(name, view, size, plate), sizeAuto: false };
  for (const s of SIZES_DESC) {
    const m = layoutFor(name, view, s, plate);
    if (m.fits) return { ...m, sizeAuto: true };
  }
  return { ...layoutFor(name, view, 's', plate), sizeAuto: true };
}

/**
 * Lay out a name in one row on ONE baseplate.
 * - size: 's' | 'm' | 'l' | 'auto' (largest size that fits the baseplate)
 * - baseplate: "HxW" (depth x width in studs, standard or custom) or 'auto'
 *   (smallest standard baseplate it fits on).
 * Check `model.fits` before building; when false the plate is left empty.
 */
export function layoutName(name, { view = 'flat', size = 'm', baseplate = '16x32' } = {}) {
  if (baseplate === 'auto') {
    for (const key of STANDARD_PLATES) {
      const m = withSize(name, view, size, key);
      if (m.fits) return { ...m, autoPlate: true };
    }
    return { ...withSize(name, view, size, STANDARD_PLATES[STANDARD_PLATES.length - 1]), autoPlate: true };
  }
  return { ...withSize(name, view, size, baseplate), autoPlate: false };
}

/**
 * When a name does not fit: a smaller letter size that fits this baseplate
 * (only when the size was chosen by hand), and the smallest standard baseplate
 * that fits at the current size (or at any size when the size is automatic).
 */
export function suggestFixes(name, { view = 'flat', size = 'm', baseplate = '16x32' } = {}) {
  const smaller =
    size === 'auto' ? null : [...SIZES].reverse().find((s) => SIZES.indexOf(s) < SIZES.indexOf(size) && layoutFor(name, view, s, baseplate).fits) ?? null;
  const bigger = STANDARD_PLATES.find((k) => k !== baseplate && withSize(name, view, size, k).fits) ?? null;
  return { size: smaller, baseplate: bigger };
}

export function dimsKey(piece) {
  const a = Math.min(piece.w, piece.h);
  const b = Math.max(piece.w, piece.h);
  return `${a}x${b}`;
}

/** Piece list, counts and size of a model (call again after recolouring its pieces). */
export function finalize(model) {
  const hasPieces = model.letters.some((l) => l.pieces.length);
  const all = model.plates.flatMap((p) => p.pieces);
  const map = new Map();
  for (const p of all) {
    const dims = dimsKey(p);
    const key = `${p.kind}:${dims}:${p.color}`;
    const item = map.get(key) ?? { key, kind: p.kind, dims, color: p.color, count: 0, part: PART_NUMBERS[p.kind]?.[dims] ?? '' };
    item.count += 1;
    map.set(key, item);
  }
  const area = (d) => d.split('x').reduce((a, b) => a * Number(b), 1);
  const pieces = [...map.values()].sort(
    (a, b) => area(a.dims) - area(b.dims) || a.dims.localeCompare(b.dims) || COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color),
  );
  const baseplateCount = 1;
  const inventory = [
    { key: `baseplate:${model.baseplate}`, kind: 'baseplate', dims: model.baseplate, color: 'grey', count: 1, part: model.bp.part },
    ...pieces,
  ];
  const bySize = {};
  const byColor = {};
  for (const p of all) {
    const d = dimsKey(p);
    bySize[d] = (bySize[d] ?? 0) + 1;
    byColor[p.color] = (byColor[p.color] ?? 0) + 1;
  }
  const heightCm = model.view === 'volume' ? model.layers * BRICK_CM + PLATE_CM : PLATE_CM * 2;
  return {
    ...model,
    hasPieces,
    inventory,
    totalPieces: all.length,
    baseplateCount,
    bySize,
    byColor,
    dimensionsCm: { w: model.bp.w * STUD_CM, d: model.bp.h * STUD_CM, h: heightCm },
  };
}
