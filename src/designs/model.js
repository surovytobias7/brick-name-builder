// Turns a design from data.js into the model shape the PDF builder and the piece
// list use (see layout.js `finalize`), and checks that it can really be built.
import { COLORS, PART_NUMBERS, STUD_CM, PLATE_CM, BRICK_CM, dimsKey } from '../lib/layout.js';
import { DESIGN_COLORS, DESIGNS } from './data.js';
import { DS } from './strings.js';
import { REINDEER } from './reindeer.js';
import { partsDesignModel } from './partsModel.js';

/** Every colour a design may use: the generator palette plus the extra design colours. */
export const ALL_COLORS = { ...COLORS, ...DESIGN_COLORS };

/** Decorations: part numbers where the piece is a standard one, and how tall they stand (in studs). */
export const DECORATIONS = {
  heart: { part: '39739', height: 0.32 },
  flower: { part: '33291', height: 0.6 },
  sunflower: { part: '', height: 0.75 },
  bouquet: { part: '19119', height: 1.9 },
  stalk: { part: '', height: 2.4 },
  dial: { part: '', height: 1.3 },
};

/** Sort order of piece colours: generator palette first, then the design colours. */
export const DESIGN_COLOR_ORDER = Object.keys(ALL_COLORS);

/** Studs a round 8x8 plate has, row by row (4, 6, 8, 8, 8, 8, 6, 4). */
export function roundHasStud(x, y, size = 8) {
  const c = (size - 1) / 2;
  return (x - c) ** 2 + (y - c) ** 2 <= (size / 2 - 0.05) ** 2;
}

/** True when the base under the given stud has a stud there. */
function baseHas(bases, x, y) {
  return bases.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h && (b.shape !== 'round' || roundHasStud(x - b.x, y - b.y, b.w)));
}

/** Overall footprint of the bases, in studs. */
export function extent(design) {
  const w = Math.max(...design.bases.map((b) => b.x + b.w));
  const h = Math.max(...design.bases.map((b) => b.y + b.h));
  return { w, h };
}

/**
 * Model of a design in the layout engine's shape: one "plate" holding every brick and
 * decoration (`bases` lists the real plates under it), an inventory and the size.
 */
export function designModel(design) {
  const { w, h } = extent(design);
  const bricks = design.bricks.map((b, i) => ({ kind: 'brick', ...b, letter: 0, row: 0, run: i }));
  const decos = design.decorations.map((d) => {
    const size = d.type === 'dial' ? 2 : 1;
    return { kind: 'deco', shape: d.type, x: d.x, y: d.y, z: d.z, w: size, h: size, color: d.color, dir: d.dir ?? 1 };
  });
  const layers = Math.max(...bricks.map((b) => b.z + 1));

  const map = new Map();
  for (const p of [...bricks, ...decos]) {
    const dims = dimsKey(p);
    const key = p.kind === 'deco' ? `deco:${p.shape}:${p.color}` : `brick:${dims}:${p.color}`;
    const item = map.get(key) ?? {
      key,
      kind: p.kind,
      shape: p.shape,
      dims,
      color: p.color,
      count: 0,
      part: p.kind === 'deco' ? DECORATIONS[p.shape].part : PART_NUMBERS.brick[dims] ?? '',
    };
    item.count += 1;
    map.set(key, item);
  }
  const area = (d) => d.split('x').reduce((a, b) => a * Number(b), 1);
  const order = (c) => DESIGN_COLOR_ORDER.indexOf(c);
  const bricksList = [...map.values()].filter((i) => i.kind === 'brick').sort((a, b) => area(a.dims) - area(b.dims) || a.dims.localeCompare(b.dims) || order(a.color) - order(b.color));
  const decoList = [...map.values()].filter((i) => i.kind === 'deco').sort((a, b) => a.shape.localeCompare(b.shape) || order(a.color) - order(b.color));

  const baseMap = new Map();
  for (const b of design.bases) {
    const dims = b.shape === 'round' ? `${b.w}x${b.h}` : `${Math.min(b.w, b.h)}x${Math.max(b.w, b.h)}`;
    const key = `baseplate:${b.shape}:${dims}:${b.color}`;
    const item = baseMap.get(key) ?? { key, kind: 'baseplate', round: b.shape === 'round', dims, color: b.color, count: 0, part: b.part };
    item.count += 1;
    baseMap.set(key, item);
  }

  const pieces = [...bricks, ...decos];
  const label = design.variant ? `${design.name} (${DS.variants[design.variant]})` : design.name;
  return {
    id: design.id,
    name: design.name,
    variant: design.variant ?? null,
    label,
    pdfDefaults: { coverTitle: label, finalCaption: label, coverSubtitle: DS.pdfSubtitle(layers) },
    pdfTips: DS.pdfTips,
    fileName: DS.fileName(design.id),
    view: 'volume',
    size: 'design',
    baseplate: design.id,
    bp: { w, h, part: design.bases[0].part },
    bases: design.bases,
    plates: [{ w, h, bases: design.bases, pieces }],
    letters: [{ char: design.name, supported: true, plate: 0, pieces }],
    layers,
    fits: true,
    hasPieces: true,
    inventory: [...baseMap.values(), ...bricksList, ...decoList],
    totalPieces: bricks.length + decos.length,
    brickCount: bricks.length,
    decoCount: decos.length,
    baseCount: design.bases.length,
    dimensionsCm: { w: w * STUD_CM, d: h * STUD_CM, h: layers * BRICK_CM + PLATE_CM },
  };
}

/**
 * Problems that would stop the design from being built: bricks that overlap, stand
 * where the base has no stud, or float (a brick above the bottom layer must rest on
 * or hang from another brick).
 */
export function checkDesign(design) {
  const problems = [];
  const cell = new Map();
  const id = (b) => `${b.x},${b.y},${b.z} ${b.w}x${b.h} ${b.color}`;
  for (const b of design.bricks) {
    for (let x = b.x; x < b.x + b.w; x++) {
      for (let y = b.y; y < b.y + b.h; y++) {
        const k = `${x},${y},${b.z}`;
        if (cell.has(k)) problems.push(`overlap at ${k}: ${id(cell.get(k))} and ${id(b)}`);
        cell.set(k, b);
      }
    }
  }
  for (const b of design.bricks) {
    let base = false;
    let held = false;
    for (let x = b.x; x < b.x + b.w; x++) {
      for (let y = b.y; y < b.y + b.h; y++) {
        if (b.z === 0 && baseHas(design.bases, x, y)) base = true;
        if (cell.has(`${x},${y},${b.z - 1}`) || cell.has(`${x},${y},${b.z + 1}`)) held = true;
      }
    }
    if (b.z === 0 && !base) problems.push(`not on the base: ${id(b)}`);
    if (b.z > 0 && !held) problems.push(`floating: ${id(b)}`);
  }
  for (const d of design.decorations) {
    const size = d.type === 'dial' ? 2 : 1;
    const footprint = [];
    for (let x = d.x; x < d.x + size; x++) for (let y = d.y; y < d.y + size; y++) footprint.push([x, y]);
    // Decorations clip onto a stud: on the base, or on the top of a brick.
    const onBase = d.z === 0 && footprint.every(([x, y]) => baseHas(design.bases, x, y) && !cell.has(`${x},${y},0`));
    const onBrick = d.z > 0 && footprint.every(([x, y]) => cell.has(`${x},${y},${d.z - 1}`) && !cell.has(`${x},${y},${d.z}`));
    if (!onBase && !onBrick) problems.push(`decoration ${d.type} at ${d.x},${d.y},${d.z} has no free stud`);
  }
  return problems;
}

/** Models made of special pieces (slopes, brackets…), listed after the letter designs. */
export const PART_DESIGNS = [REINDEER];

export const DESIGN_MODELS = [...DESIGNS.map(designModel), ...PART_DESIGNS.map(partsDesignModel)];
