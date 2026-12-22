// Turns a model made of special pieces (reindeer.js) into the model shape the designs
// tab, the booklet and the one-sheet plans use, and checks that it can be built.
import { STUD_CM } from '../lib/layout.js';
import { PART_TYPES, containsTest, partKey, placement, solidBoxes, worldStuds } from './parts.js';
import { DS } from './strings.js';

/** Piece kinds by key (type + parameters), so a parts list entry can be drawn again. */
export const PART_SPECS = new Map();

/** Sort order of the parts list: by type as listed in PART_TYPES, then by size. */
const TYPE_ORDER = Object.keys(PART_TYPES);

/** A piece as the step lists and the PDF parts callouts count it. */
function stepPiece(p) {
  const shape = partKey(p.type, p.params);
  if (!PART_SPECS.has(shape)) PART_SPECS.set(shape, { type: p.type, params: p.params ?? {} });
  return { ...p, kind: 'part', shape, w: 1, h: 1 };
}

/** World box around pieces (studs included), in studs. */
export function partsBounds(parts) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) {
    const { box } = placement(p);
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], box.min[i]);
      max[i] = Math.max(max[i], box.max[i]);
    }
  }
  return { min, max };
}

export function partsDesignModel(design) {
  const pieces = design.parts.map(stepPiece);
  const byId = new Map(pieces.map((p) => [p.id, p]));

  // Steps in the shape the booklet expects: `current` (new pieces), `done` (everything built
  // so far), `frame` (what the picture is framed on: the model at the end of the step's
  // stage, so the scale only changes from one stage to the next) and `plate` (always 0: the
  // model is one build from the bottom to the top, without numbered bags).
  const steps = [];
  const doneByStage = new Map();
  for (const s of design.steps) {
    const current = s.add.map((id) => byId.get(id));
    const done = [...(steps.at(-1)?.done ?? []), ...current];
    doneByStage.set(s.stage, done);
    steps.push({ stage: s.stage, view: s.view ?? null, plate: 0, current, done });
  }
  for (const s of steps) s.frame = doneByStage.get(s.stage);

  const map = new Map();
  for (const p of pieces) {
    const key = `part:${p.shape}:${p.color}`;
    const def = PART_TYPES[p.type];
    const item = map.get(key) ?? {
      key,
      kind: 'part',
      shape: p.shape,
      type: p.type,
      params: p.params ?? {},
      dims: '1x1',
      color: p.color,
      count: 0,
      part: def.part(p.params ?? {}),
      name: def.name(p.params ?? {}),
    };
    item.count += 1;
    map.set(key, item);
  }
  const inventory = [...map.values()].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || a.name.localeCompare(b.name) || a.color.localeCompare(b.color));

  const { min, max } = partsBounds(pieces);
  const w = Math.round(max[0] - min[0]);
  const d = Math.round(max[2] - min[2]);
  const label = design.label ?? design.name;
  return {
    id: design.id,
    kind: 'parts',
    name: design.name,
    variant: null,
    label,
    pdfDefaults: { coverTitle: label, finalCaption: label, coverSubtitle: DS.partsSubtitle(pieces.length) },
    pdfTips: DS.partsTips,
    fileName: DS.fileName(design.id),
    view: 'volume',
    size: 'design',
    baseplate: design.id,
    bp: { w, h: d },
    parts: pieces,
    steps,
    // One "plate" with everything, so code that walks plates (colour keys) still works.
    plates: [{ pieces }],
    fits: true,
    hasPieces: true,
    inventory,
    totalPieces: pieces.length,
    brickCount: pieces.length,
    decoCount: 0,
    baseCount: 0,
    dimensionsCm: { w: w * STUD_CM, d: d * STUD_CM, h: (max[1] - min[1]) * STUD_CM },
  };
}

const EPS = 1e-6;
const overlap = (a, b) => [0, 1, 2].every((i) => a.min[i] < b.max[i] - EPS && b.min[i] < a.max[i] - EPS);

/**
 * Sample spacing (studs) when boxes overlap: overlaps thinner than about this are taken as
 * the normal fit between real pieces, anything bigger is found.
 */
const SAMPLE = 0.1;

/** A hair's shift: a sample right on a face two pieces share is not inside both. */
const HAIR = [1e-6, 1.3e-6, 1.7e-6];

/** Boxes that overlap may still hold shapes that do not (a cut corner, a curve): look inside. */
function shapesOverlap(inA, inB, x, y) {
  const both = (p, sign) => {
    const q = p.map((v, i) => v + sign * HAIR[i]);
    return inA(q) && inB(q);
  };
  const lo = [0, 1, 2].map((i) => Math.max(x.min[i], y.min[i]));
  const hi = [0, 1, 2].map((i) => Math.min(x.max[i], y.max[i]));
  const n = hi.map((h, i) => Math.max(2, Math.ceil((h - lo[i]) / SAMPLE)));
  for (let i = 0; i < n[0]; i++) {
    for (let j = 0; j < n[1]; j++) {
      for (let k = 0; k < n[2]; k++) {
        const p = [i, j, k].map((m, axis) => lo[axis] + ((m + 0.5) / n[axis]) * (hi[axis] - lo[axis]));
        if (both(p, 1) && both(p, -1)) return true;
      }
    }
  }
  return false;
}

/**
 * Problems that would stop the model from being built: pieces that overlap, steps that
 * add nothing, add a piece twice or forget one, and pieces not clipped onto anything built
 * before them.
 */
export function checkPartsDesign(design) {
  const problems = [];
  const boxes = new Map(design.parts.map((p) => [p.id, solidBoxes(p).filter((b) => !b.print)]));
  const inside = new Map(design.parts.map((p) => [p.id, containsTest(p)]));
  for (let i = 0; i < design.parts.length; i++) {
    for (let j = i + 1; j < design.parts.length; j++) {
      const [a, b] = [design.parts[i].id, design.parts[j].id];
      if (boxes.get(a).some((x) => boxes.get(b).some((y) => overlap(x, y) && shapesOverlap(inside.get(a), inside.get(b), x, y)))) problems.push(`overlap: ${a} and ${b}`);
    }
  }
  const added = design.steps.flatMap((s) => s.add);
  for (const p of design.parts) {
    const n = added.filter((id) => id === p.id).length;
    if (n !== 1) problems.push(`${p.id} is added ${n} times`);
  }
  design.steps.forEach((s, i) => {
    if (!s.add.length) problems.push(`step ${i + 1} adds nothing`);
  });
  for (const id of added) if (!boxes.has(id)) problems.push(`unknown piece ${id}`);
  // Unknown pieces are reported above; the connection checks below leave them out.
  const known = (s) => s.add.filter((id) => boxes.has(id));
  // Two pieces hold together when a stud of one goes into the other, seated flush: right
  // past the stud's base, in the direction it points, is inside the other piece.
  const studs = new Map(design.parts.map((p) => [p.id, worldStuds(p)]));
  const clips = (a, b) => studs.get(a).some((st) => inside.get(b)(st.c.map((v, i) => v + st.dir[i] * 0.05)));
  const touching = (a, b) => clips(a, b) || clips(b, a);
  // After every step, each piece built so far must hold on (through the pieces it clips to)
  // to the table: nothing may hang in the air waiting for a later step.
  const bottom = (id) => Math.min(...boxes.get(id).map((b) => b.min[1]));
  /** The pieces of `ids` that hold on to the `start` ones, directly or through others. */
  const holding = (ids, start) => {
    const reached = new Set(start);
    for (let grew = true; grew; ) {
      grew = false;
      for (const id of ids) {
        if (!reached.has(id) && [...reached].some((q) => touching(id, q))) {
          reached.add(id);
          grew = true;
        }
      }
    }
    return reached;
  };
  const built = [];
  design.steps.forEach((s, i) => {
    built.push(...known(s));
    if (!built.length) return;
    const low = Math.min(...built.map(bottom));
    const reached = holding(built, built.filter((id) => bottom(id) <= low + EPS));
    for (const id of built) if (!reached.has(id)) problems.push(`step ${i + 1}: ${id} hangs in the air`);
  });
  // The finished model is one piece.
  const all = design.parts.map((p) => p.id);
  const reached = holding(all, all.slice(0, 1));
  for (const id of all) if (!reached.has(id)) problems.push(`${id} is not connected to ${all[0]}`);
  return problems;
}
