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
  const builds = [...new Set(design.steps.map((s) => s.build))];
  const lastBuild = builds[builds.length - 1];

  // Steps in the shape the booklet expects: `current` (new pieces), `done` (what is in the
  // picture), `frame` (what the picture is framed on, so the scale never jumps within a
  // build) and `plate` (sub-build number; a numbered bag marks where each one starts).
  const steps = [];
  const doneByBuild = new Map();
  for (const s of design.steps) {
    const current = s.add.map((id) => byId.get(id));
    const done = s.build === lastBuild && !current.length ? pieces : [...(doneByBuild.get(s.build) ?? []), ...current];
    doneByBuild.set(s.build, done);
    steps.push({ build: s.build, view: s.view ?? null, plate: s.build === lastBuild && !current.length ? steps[steps.length - 1]?.plate ?? 0 : builds.indexOf(s.build), current, done });
  }
  for (const s of steps) s.frame = s.build === lastBuild && !s.current.length ? pieces : doneByBuild.get(s.build);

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
    // One "plate" per sub-build, so code that walks plates (colour keys) still works.
    plates: builds.map((b) => ({ pieces: pieces.filter((p) => design.steps.some((s) => s.build === b && s.add.includes(p.id))) })),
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

/** Boxes that overlap may still hold shapes that do not (a cut corner, a curve): look inside. */
function shapesOverlap(inA, inB, x, y) {
  const lo = [0, 1, 2].map((i) => Math.max(x.min[i], y.min[i]));
  const hi = [0, 1, 2].map((i) => Math.min(x.max[i], y.max[i]));
  const n = hi.map((h, i) => Math.max(2, Math.ceil((h - lo[i]) / SAMPLE)));
  for (let i = 0; i < n[0]; i++) {
    for (let j = 0; j < n[1]; j++) {
      for (let k = 0; k < n[2]; k++) {
        const p = [i, j, k].map((m, axis) => lo[axis] + ((m + 0.5) / n[axis]) * (hi[axis] - lo[axis]));
        if (inA(p) && inB(p)) return true;
      }
    }
  }
  return false;
}

/**
 * Problems that would stop the model from being built: pieces that overlap, steps that
 * add a piece twice or forget one, and pieces not clipped onto anything built before them.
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
  for (const id of added) if (!boxes.has(id)) problems.push(`unknown piece ${id}`);
  // Unknown pieces are reported above; the connection checks below leave them out.
  const known = (s) => s.add.filter((id) => boxes.has(id));
  // Two pieces hold together when a stud of one goes into the other, seated flush: right
  // past the stud's base, in the direction it points, is inside the other piece.
  const studs = new Map(design.parts.map((p) => [p.id, worldStuds(p)]));
  const clips = (a, b) => studs.get(a).some((st) => inside.get(b)(st.c.map((v, i) => v + st.dir[i] * 0.05)));
  const touching = (a, b) => clips(a, b) || clips(b, a);
  // After every step, each piece built so far must hold on (through the pieces it clips to)
  // to the bottom of its sub-build: nothing may hang in the air waiting for a later step.
  const bottom = (id) => Math.min(...boxes.get(id).map((b) => b.min[1]));
  const doneSoFar = new Map();
  design.steps.forEach((s, i) => {
    const ids = [...(doneSoFar.get(s.build) ?? []), ...known(s)];
    doneSoFar.set(s.build, ids);
    if (!ids.length) return;
    const low = Math.min(...ids.map(bottom));
    const reached = new Set(ids.filter((id) => bottom(id) <= low + EPS));
    for (let grew = true; grew; ) {
      grew = false;
      for (const id of ids) {
        if (!reached.has(id) && [...reached].some((q) => touching(id, q))) {
          reached.add(id);
          grew = true;
        }
      }
    }
    for (const id of ids) if (!reached.has(id)) problems.push(`step ${i + 1}: ${id} hangs in the air`);
  });
  // Each sub-build, once finished, is one piece; so is the whole model.
  const groups = [...new Set(design.steps.map((s) => s.build))].map((b) => design.steps.filter((s) => s.build === b).flatMap(known));
  for (const ids of [...groups.filter((g) => g.length), design.parts.map((p) => p.id)]) {
    const reached = new Set([ids[0]]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const id of ids) {
        if (!reached.has(id) && [...reached].some((q) => touching(id, q))) {
          reached.add(id);
          grew = true;
        }
      }
    }
    for (const id of ids) if (!reached.has(id)) problems.push(`${id} is not connected to ${ids[0]}`);
  }
  return problems;
}
