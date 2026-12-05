// Pure layout engine shared by the React app, the PDF builder and the static
// page generator. Units are studs (1 stud = 8 mm) and brick layers (9.6 mm).
import { glyphFor, GLYPH_ROWS, BLANK_COLS, WIDE_BLANK_COLS, SPACE_COLS, normalizeName } from './font.js';

export const COLORS = {
  red: '#c91a09',
  green: '#237841',
  blue: '#0055bf',
  yellow: '#f2cd37',
};
/** Fixed colour cycle: the same name always produces the same build. */
export const COLOR_CYCLE = ['red', 'green', 'blue', 'yellow'];

export const SIZES = ['s', 'm', 'l'];
export const VIEWS = ['flat', 'volume'];
export const BASEPLATES = {
  '16x32': { w: 32, h: 16, part: '3857' },
  '32x32': { w: 32, h: 32, part: '3811' },
};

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
const BRICK_LENGTHS = [6, 4, 3, 2, 1];
const VOLUME_DEPTH = 2;

const GAP = 1; // studs between letters and between lines

export const PART_NUMBERS = {
  plate: { '1x1': '3024', '1x2': '3023', '1x3': '3623', '1x4': '3710', '1x6': '3666', '1x8': '3460', '2x2': '3022', '2x3': '3021', '2x4': '3020', '2x6': '3795', '2x8': '3034', '2x10': '3832' },
  brick: { '1x2': '3004', '2x2': '3003', '2x3': '3002', '2x4': '3001', '2x6': '2456' },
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

/**
 * Greedy line/plate packing. Each token gets {plate, line, x}.
 * Returns number of plates used and the line count per plate.
 */
function pack(tokens, widthOf, plateW, linesPerPlate) {
  let plate = 0;
  let line = 0;
  let x = 0;
  let lineHasContent = false;
  const linesUsed = [1];
  for (const t of tokens) {
    const w = widthOf(t);
    if (t.space && !lineHasContent) {
      t.skip = true;
      continue;
    }
    if (lineHasContent && x + w > plateW) {
      line += 1;
      x = 0;
      lineHasContent = false;
      if (line >= linesPerPlate) {
        plate += 1;
        line = 0;
        linesUsed.push(0);
      }
      linesUsed[plate] = line + 1;
      if (t.space) {
        t.skip = true;
        continue;
      }
    }
    Object.assign(t, { plate, line, x });
    x += w + GAP;
    lineHasContent = true;
  }
  return { plateCount: plate + 1, linesUsed };
}

function colorAt(letterIndex, row, run) {
  return COLOR_CYCLE[(letterIndex + row + run) % COLOR_CYCLE.length];
}

/** Flat mosaic layout: plates seen from above on one or more baseplates. */
export function layoutFlat(name, size = 'm', baseplate = '16x32') {
  const s = FLAT_SCALE[size] ?? 2;
  const bp = BASEPLATES[baseplate] ?? BASEPLATES['16x32'];
  const lineH = GLYPH_ROWS * s;
  const linesPerPlate = Math.max(1, Math.floor((bp.h + GAP) / (lineH + GAP)));
  const tokens = tokenize(name, false);
  const { plateCount, linesUsed } = pack(tokens, (t) => t.cols * s, bp.w, linesPerPlate);

  const plates = Array.from({ length: plateCount }, () => ({ w: bp.w, h: bp.h, pieces: [] }));
  const letters = [];
  let letterNo = 0;
  for (const t of tokens) {
    if (t.skip || t.space) continue;
    const used = linesUsed[t.plate];
    const offsetY = Math.floor((bp.h - (used * lineH + (used - 1) * GAP)) / 2);
    const baseY = offsetY + t.line * (lineH + GAP);
    const pieces = [];
    if (t.glyph) {
      t.glyph.forEach((row, r) => {
        runsOf(row).forEach((run, ri) => {
          const color = colorAt(letterNo, r, ri);
          let y = baseY + r * s;
          for (const stripH of FLAT_STRIPS[s]) {
            let x = t.x + run.start * s;
            for (const len of splitRun(run.len * s, FLAT_LENGTHS[stripH])) {
              pieces.push({ kind: 'plate', x, y, w: len, h: stripH, color, letter: letters.length });
              x += len;
            }
            y += stripH;
          }
        });
      });
    }
    plates[t.plate].pieces.push(...pieces);
    letters.push({ char: t.char, supported: Boolean(t.glyph), plate: t.plate, pieces });
    letterNo += 1;
  }
  return finalize({ view: 'flat', size, baseplate, name: normalizeName(name), plates, letters, bp });
}

/**
 * Standing letters: 2-stud-deep walls of 2xN bricks with staggered joints.
 * The name is one continuous row: as many baseplates as needed are joined edge
 * to edge into a single strip (plate.segments) and the row is centred on it.
 * Bricks may cross a seam between baseplates, which also ties them together.
 */
export function layoutVolume(name, size = 'm', baseplate = '16x32') {
  const sc = VOLUME_SCALE[size] ?? VOLUME_SCALE.m;
  const bp = BASEPLATES[baseplate] ?? BASEPLATES['16x32'];
  const tokens = tokenize(name, true, sc.wide).filter((t, i, all) => !(t.space && (i === 0 || all[i - 1].space)));
  while (tokens.length && tokens[tokens.length - 1].space) tokens.pop();
  const rows = GLYPH_ROWS + 2;
  const layers = rows * sc.y;

  const rowWidth = tokens.reduce((sum, t, i) => sum + t.cols * sc.x + (i ? GAP : 0), 0);
  const segments = Math.max(1, Math.ceil(rowWidth / bp.w));
  const strip = { w: segments * bp.w, h: bp.h, segments, pieces: [] };
  const z0 = Math.floor((bp.h - VOLUME_DEPTH) / 2);
  let cursor = Math.floor((strip.w - rowWidth) / 2);

  const letters = [];
  let letterNo = 0;
  for (const t of tokens) {
    const x0 = cursor;
    cursor += t.cols * sc.x + GAP;
    if (t.space) continue;
    const pieces = [];
    if (t.glyph) {
      for (let layer = 0; layer < layers; layer++) {
        const fontRow = rows - 1 - Math.floor(layer / sc.y);
        runsOf(t.glyph[fontRow]).forEach((run, ri) => {
          const color = colorAt(letterNo, layer, ri);
          let parts = splitRun(run.len * sc.x, BRICK_LENGTHS);
          // Brick bond: odd layers lay the same run in reverse order so seams never line up.
          if (layer % 2 === 1) parts = parts.reverse();
          let x = x0 + run.start * sc.x;
          for (const len of parts) {
            pieces.push({ kind: 'brick', x, y: z0, z: layer, w: len, h: VOLUME_DEPTH, color, letter: letters.length });
            x += len;
          }
        });
      }
    }
    strip.pieces.push(...pieces);
    letters.push({ char: t.char, supported: Boolean(t.glyph), plate: 0, pieces });
    letterNo += 1;
  }
  return finalize({ view: 'volume', size, baseplate, name: normalizeName(name), plates: [strip], letters, bp, layers });
}

export function layoutName(name, { view = 'flat', size = 'm', baseplate = '16x32' } = {}) {
  return view === 'volume' ? layoutVolume(name, size, baseplate) : layoutFlat(name, size, baseplate);
}

export function dimsKey(piece) {
  const a = Math.min(piece.w, piece.h);
  const b = Math.max(piece.w, piece.h);
  return `${a}x${b}`;
}

function finalize(model) {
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
    (a, b) => area(a.dims) - area(b.dims) || a.dims.localeCompare(b.dims) || COLOR_CYCLE.indexOf(a.color) - COLOR_CYCLE.indexOf(b.color),
  );
  // A plate object can be a strip of several baseplates joined edge to edge.
  const baseplateCount = model.plates.reduce((n, p) => n + (p.segments ?? 1), 0);
  const inventory = [
    { key: `baseplate:${model.baseplate}`, kind: 'baseplate', dims: model.baseplate, color: 'grey', count: baseplateCount, part: model.bp.part },
    ...pieces,
  ];
  const bySize = {};
  const byColor = {};
  for (const p of all) {
    const d = dimsKey(p);
    bySize[d] = (bySize[d] ?? 0) + 1;
    byColor[p.color] = (byColor[p.color] ?? 0) + 1;
  }
  const widthStuds = model.plates.reduce((n, p) => n + p.w, 0);
  const heightCm = model.view === 'volume' ? model.layers * BRICK_CM + PLATE_CM : PLATE_CM * 2;
  return {
    ...model,
    hasPieces,
    inventory,
    totalPieces: all.length,
    baseplateCount,
    bySize,
    byColor,
    dimensionsCm: { w: widthStuds * STUD_CM, d: model.bp.h * STUD_CM, h: heightCm },
  };
}
