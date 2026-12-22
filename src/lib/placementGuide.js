// Where to put the first bricks on the baseplate: arrows with stud counts.
//
// `measurePlacement` is pure counting (tested in node); `placementGuide` turns it into an
// overlay for renderBoxes: dimension lines outside the plate, numbers in white pills and
// the counted studs coloured on the plate, so they can be counted one by one.
import { PLATE_H, baseplateBoxes, piecesToBoxes, project, sceneBounds } from './isoRender.js';

/** Left to right (magenta) and front to back (orange): two colours, so the counted studs do not run together. */
const ACROSS = '#e0007a';
const DEPTH = '#f27a00';
const HALO = '#ffffff';
const DIGITS = '#17142c';
const DIGIT_EM = 0.716; // height of a digit of the bold sans font, in ems
const STUD_TOP = PLATE_H + 0.18;
const STUD_R = 0.3;

/** True when the plate has a stud at column x, row y (a round plate lacks the corner studs). */
function hasStud(plate, x, y) {
  const bases = plate.bases ?? [{ x: 0, y: 0, w: plate.w, h: plate.h }];
  return bases.some((b) => {
    const bx = x - b.x;
    const by = y - b.y;
    if (bx < 0 || by < 0 || bx >= b.w || by >= b.h) return false;
    if (b.shape !== 'round') return true;
    const c = (b.w - 1) / 2;
    return (bx - c) ** 2 + (by - c) ** 2 <= (b.w / 2 - 0.05) ** 2;
  });
}

const range = (from, to) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/** Merge [from, to] ranges that touch or overlap. */
function merge(ranges) {
  const out = [];
  for (const [from, to] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && from <= last.to) last.to = Math.max(last.to, to);
    else out.push({ from, to });
  }
  return out;
}

/**
 * Count the free studs around the first pieces of a plate (layout coordinates: x from the
 * left, y from the back). Bricks: every free run of the row the leftmost brick stands in.
 * Flat plates (`pieces` = the first letter): only the distance of the letter from the edges.
 * Returns null without pieces, else
 * - groups: [{ from, to }] pieces standing side by side, left to right
 * - edge: y of the front side of the piece(s) the left-to-right runs are counted at
 * - across: [{ kind: 'left' | 'gap' | 'right', from, to, studs, cells: [[x, y], …] }]
 * - depth: [{ kind: 'front' | 'back', from, to, studs, cells }] with from/to as y
 * `cells` are the studs to count: `studs` of them, all really on the plate.
 */
export function measurePlacement(plate, pieces) {
  const list = pieces.filter((p) => p.kind !== 'deco');
  if (!list.length) return null;
  const flat = list.every((p) => p.kind === 'plate');

  let groups;
  let back; // rows [back, front) the measured pieces stand in
  let front;
  let edge; // front side of the row that is counted left to right
  let columns; // columns with a piece at the front edge, used to count front to back
  if (flat) {
    groups = [{ from: Math.min(...list.map((p) => p.x)), to: Math.max(...list.map((p) => p.x + p.w)) }];
    back = Math.min(...list.map((p) => p.y));
    front = Math.max(...list.map((p) => p.y + p.h));
    // Left to right in line with the leftmost plate (the front one, when several are).
    edge = Math.max(...list.filter((p) => p.x === groups[0].from).map((p) => p.y + p.h));
    columns = list.filter((p) => p.y + p.h === front).flatMap((p) => range(p.x, p.x + p.w));
  } else {
    // The leftmost brick (the front one of a pair) and every brick standing in its row.
    const first = [...list].sort((a, b) => a.x - b.x || b.y + b.h - (a.y + a.h))[0];
    back = first.y;
    front = first.y + first.h;
    edge = front;
    groups = merge(list.filter((p) => p.y < front && p.y + p.h > back).map((p) => [p.x, p.x + p.w]));
    columns = range(first.x, first.x + first.w);
  }

  // Studs of the row the pieces stand in; an edge is where this row really ends.
  const studsIn = (from, to, y) => range(from, to).filter((x) => hasStud(plate, x, y));
  const row = edge - 1;
  const all = studsIn(0, plate.w, row);
  const left = Math.min(all[0] ?? 0, groups[0].from);
  const right = Math.max((all[all.length - 1] ?? plate.w - 1) + 1, groups[groups.length - 1].to);
  const runs = [{ kind: 'left', from: left, to: groups[0].from }];
  for (let i = 1; i < groups.length; i++) runs.push({ kind: 'gap', from: groups[i - 1].to, to: groups[i].from });
  if (!flat) runs.push({ kind: 'right', from: groups[groups.length - 1].to, to: right });
  // Count in the row in front of the pieces (nothing hides it) when it is as long there.
  const same = (y) => runs.every((r) => studsIn(r.from, r.to, y).length === studsIn(r.from, r.to, row).length);
  const markRow = !flat && edge < plate.h && same(edge) ? edge : row;
  const across = runs.map((r) => {
    const cells = studsIn(r.from, r.to, markRow).map((x) => [x, markRow]);
    return { ...r, studs: cells.length, cells };
  });

  // Front to back: the piece's column with the most studs (on a round plate they differ).
  const longest = (from, to) =>
    [...new Set(columns)].map((x) => range(from, to).filter((y) => hasStud(plate, x, y)).map((y) => [x, y])).reduce((a, b) => (b.length > a.length ? b : a), []);
  const toFront = longest(front, plate.h);
  const depth = [{ kind: 'front', from: front, to: plate.h, studs: toFront.length, cells: toFront }];
  if (flat) {
    const x = Math.min(...list.filter((p) => p.y === back).map((p) => p.x));
    const cells = range(0, back).filter((y) => hasStud(plate, x, y)).map((y) => [x, y]);
    depth.push({ kind: 'back', from: 0, to: back, studs: cells.length, cells });
  }
  return { groups, edge, back, front, across, depth };
}

const add = ([ax, ay], [bx, by], k = 1) => [ax + bx * k, ay + by * k];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const unit = (a, b) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
};

/** Digit height in pixels for a picture of this size: 14 px in a small plan cell, 36 px on an A4 page. */
function digitSize(width, height, scale) {
  const g = Math.sqrt(width * height);
  const small = Math.min(14, 0.042 * g);
  return Math.max(small, Math.min(0.03 * g, Math.max(0.022 * g, 0.85 * scale)));
}

/**
 * Positions (in pixels) of all lines and numbers for one picture: S maps world points to
 * pixels, `clip` keeps the numbers inside the picture.
 */
function arrange(m, plate, S, scale, width, height, clip) {
  const digit = digitSize(width, height, scale);
  const lw = Math.max(1, digit * 0.13);
  const head = { len: digit * 0.72, half: digit * 0.34 };
  const pillH = digit * 1.5;
  const pillW = (label) => Math.max(pillH, label.length * digit * 0.78 + digit * 0.75);
  const W = (x, y) => S(x, PLATE_H, plate.h - y); // layout x, y → pixels on the plate's top
  const pills = [];
  const helpers = [];

  const ux = unit(W(0, 0), W(1, 0)); // along x, down-right
  const uy = unit(W(0, 0), W(0, 1)); // towards the front, down-left
  const cross = ux[0] * uy[1] - ux[1] * uy[0]; // sine of the angle between them
  const nx = [-ux[1], ux[0]]; // away from the plate, below its front edge
  const ny = [-uy[1], uy[0]].map((v) => (-uy[1] > 0 ? -v : v)); // away from the plate, left of its left edge
  const perY = Math.hypot(...add(W(0, 1), W(0, 0), -1));

  const free = (r) =>
    pills.every((q) => r.x + r.w / 2 + 2 <= q.x - q.w / 2 || q.x + q.w / 2 + 2 <= r.x - r.w / 2 || r.y + r.h / 2 + 2 <= q.y - q.h / 2 || q.y + q.h / 2 + 2 <= r.y - r.h / 2) &&
    (!clip || (r.x - r.w / 2 >= 1 && r.x + r.w / 2 <= width - 1 && r.y - r.h / 2 >= 1 && r.y + r.h / 2 <= height - 1));
  /** Put the number of a line next to its middle `c`, away from the plate along `n`; shift it when the place is taken. */
  const placePill = (label, c, u, n, color, onLine) => {
    const w = pillW(label);
    const near = onLine ? 0 : Math.abs(n[0]) * (w / 2) + Math.abs(n[1]) * (pillH / 2) + head.half + lw;
    const rowStep = pillH + 3;
    let best = null;
    for (const k of [0, 1, 2, 3]) {
      for (const shift of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) {
        const [x, y] = add(add(c, n, near + k * rowStep), u, shift * w);
        const r = { label, x, y, w, h: pillH, color, leader: k || (onLine && shift) ? c : null };
        best ??= r;
        if (free(r)) {
          pills.push(r);
          return;
        }
      }
    }
    // No free place at all: keep it readable inside the picture.
    if (clip) {
      best.x = Math.min(Math.max(best.x, best.w / 2 + 1), width - best.w / 2 - 1);
      best.y = Math.min(Math.max(best.y, best.h / 2 + 1), height - best.h / 2 - 1);
    }
    pills.push(best);
  };
  const lengthOf = (l) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
  const fitsOnLine = (l) => lengthOf(l) >= pillW(l.label) * 1.15 + head.len * 2.6;

  // Left to right: one line in front of the plate (below its visible front side).
  const face = PLATE_H * scale * ux[0];
  const outX = ((face + head.half + digit * 0.35) / cross) / perY; // in studs
  const lineY = plate.h + outX;
  const runs = m.across.filter((r) => r.studs > 0 || r.kind === 'left');
  const round = plate.bases?.some((b) => b.shape === 'round');
  const edges = new Set();
  const acrossLines = [];
  for (const r of runs) {
    for (const x of [r.from, r.to]) {
      if (edges.has(x)) continue;
      edges.add(x);
      // From the brick's front corner, or from the plate's own edge.
      const isEdge = (r.kind === 'left' && x === r.from) || (r.kind === 'right' && x === r.to);
      const y0 = isEdge ? (round ? m.edge - 0.5 : plate.h) : m.edge;
      helpers.push({ a: W(x, y0), b: add(W(x, lineY), uy, head.half + lw), color: ACROSS });
    }
    acrossLines.push({ a: W(r.from, lineY), b: W(r.to, lineY), label: String(r.studs), color: ACROSS });
  }

  // Front to back: left of the plate.
  const perX = Math.hypot(...add(W(1, 0), W(0, 0), -1));
  const lineX = Math.min(0, m.across[0].from) - (head.half + digit * 0.35) / cross / perX;
  const depthLines = [];
  for (const r of m.depth) {
    if (!r.studs) continue;
    const x0 = r.cells[0][0];
    for (const y of [r.from, r.to]) {
      const atPiece = y === m.front || y === m.back;
      helpers.push({ a: W(atPiece ? x0 : round ? x0 + 1 : 0, y), b: add(W(lineX, y), ux, -head.half - lw), color: DEPTH });
    }
    depthLines.push({ a: W(lineX, r.from), b: W(lineX, r.to), label: String(r.studs), color: DEPTH });
  }

  for (const l of depthLines) placePill(l.label, mid(l.a, l.b), uy, ny, DEPTH, false);
  const onLine = acrossLines.every(fitsOnLine);
  for (const l of acrossLines) placePill(l.label, mid(l.a, l.b), ux, nx, ACROSS, onLine);
  return { digit, lw, head, pills, lines: [...acrossLines, ...depthLines], helpers };
}

function stroke(ctx, a, b, color, width, dash = []) {
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** A line with an arrow head at both ends (smaller heads on a very short line). */
function arrow(ctx, { a, b, color }, lw, head, halo) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 1) return;
  const u = unit(a, b);
  const n = [-u[1], u[0]];
  const hl = Math.min(head.len, len * 0.42);
  const hh = head.half * Math.max(0.75, hl / head.len);
  const heads = [[a, 1], [b, -1]].map(([tip, dir]) => {
    const foot = add(tip, u, hl * dir);
    return [tip, add(foot, n, hh), add(foot, n, -hh)];
  });
  const tri = (pts) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.closePath();
  };
  const from = add(a, u, hl * 0.8);
  const to = add(b, u, -hl * 0.8);
  stroke(ctx, from, to, HALO, lw + halo * 2);
  ctx.strokeStyle = HALO;
  ctx.lineWidth = halo * 2;
  for (const h of heads) {
    tri(h);
    ctx.stroke();
  }
  stroke(ctx, from, to, color, lw);
  ctx.fillStyle = color;
  for (const h of heads) {
    tri(h);
    ctx.fill();
  }
}

function drawGuide(ctx, m, plate, S, scale) {
  const { width, height } = ctx.canvas;
  const { digit, lw, head, pills, lines, helpers } = arrange(m, plate, S, scale, width, height, true);
  const halo = Math.max(1, digit * 0.09);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const thin = Math.max(0.9, lw * 0.6);
  ctx.lineCap = 'butt';
  // Many lines on a tiny plate: without their white edges the plate stays visible.
  const dense = scale < digit * 0.5;
  for (const h of helpers) {
    if (!dense) stroke(ctx, h.a, h.b, 'rgba(255,255,255,0.9)', thin + halo * 1.3);
    stroke(ctx, h.a, h.b, h.color, thin, [digit * 0.22, digit * 0.24]);
  }
  // The counted studs: coloured tops with a white ring.
  const mark = (x, y, color) => {
    const d = plate.h - y - 0.5;
    const c = S(x + 0.5, STUD_TOP, d);
    const ex = add(S(x + 1.5, STUD_TOP, d), c, -1);
    const ed = add(S(x + 0.5, STUD_TOP, d + 1), c, -1);
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const t = (i / 32) * Math.PI * 2;
      const p = add(add(c, ex, Math.cos(t) * STUD_R * 1.12), ed, Math.sin(t) * STUD_R * 1.12);
      if (i) ctx.lineTo(...p);
      else ctx.moveTo(...p);
    }
    ctx.closePath();
    ctx.strokeStyle = HALO;
    ctx.lineWidth = Math.max(1.4, scale * 0.1);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  };
  for (const r of m.depth) for (const [x, y] of r.cells) mark(x, y, DEPTH);
  for (const r of m.across) for (const [x, y] of r.cells) mark(x, y, ACROSS);

  ctx.lineCap = 'round';
  for (const l of lines) arrow(ctx, l, lw, head, halo);
  for (const p of pills) {
    if (!p.leader) continue;
    stroke(ctx, p.leader, [p.x, p.y], HALO, thin + halo * 2);
    stroke(ctx, p.leader, [p.x, p.y], p.color, thin);
  }
  ctx.font = `bold ${digit / DIGIT_EM}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const p of pills) {
    const box = (grow) => {
      ctx.beginPath();
      ctx.roundRect(p.x - p.w / 2 - grow, p.y - p.h / 2 - grow, p.w + grow * 2, p.h + grow * 2, p.h / 2 + grow);
    };
    ctx.fillStyle = HALO;
    box(halo * 0.6);
    ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = lw * 0.85;
    box(-lw * 0.42);
    ctx.stroke();
    ctx.fillStyle = DIGITS;
    ctx.fillText(p.label, p.x, p.y + digit / 2);
  }
  ctx.restore();
}

/**
 * World points around everything the guide draws outside the plate. The numbers have a size
 * in pixels, so the room they need is worked out for a picture of `width` x `height`.
 */
function reserve(m, plate, { width, height }) {
  const b = sceneBounds([...baseplateBoxes(plate), ...piecesToBoxes(plate.pieces, plate.h)]);
  const pad = 9;
  let corners = [];
  for (let i = 0; i < 5; i++) {
    const xs = [b.minX, b.maxX, ...corners.map((c) => c[0])];
    const ys = [b.minY, b.maxY, ...corners.map((c) => c[1])];
    const s = Math.min((width - pad * 2) / (Math.max(...xs) - Math.min(...xs)), (height - pad * 2) / (Math.max(...ys) - Math.min(...ys)));
    const S = (x, y, d) => project(x, y, d).map((v) => v * s);
    const { pills, lines } = arrange(m, plate, S, s, width, height, false);
    corners = [
      ...pills.flatMap((p) => [[p.x - p.w / 2, p.y - p.h / 2], [p.x + p.w / 2, p.y + p.h / 2]]),
      ...lines.flatMap((l) => [l.a, l.b]),
    ].map((c) => c.map((v) => v / s));
  }
  // Any world point that lands on the wanted screen position will do: take it at depth 0.
  const [ax, ay] = project(1, 0, 0);
  return corners.map(([sx, sy]) => [sx / ax, (sx / ax) * ay - sy, 0]);
}

/**
 * Guide for the first step of a baseplate, or null when the step needs none (a later step,
 * or a model of special pieces without a plate). Returns an `overlay` for renderBoxes:
 * { points, draw }. `picture` (optional) is the size the picture will have, in pixels; it
 * only decides how much room is kept for the numbers.
 */
export function placementGuide(model, step, picture = { width: 370, height: 300 }) {
  const plate = model.plates?.[step?.plate];
  if (!plate || !step.current?.length || step.done?.length > step.current.length) return null;
  const m = measurePlacement(plate, step.current);
  if (!m) return null;
  return {
    points: reserve(m, plate, picture),
    draw: (ctx, { S, scale }) => drawGuide(ctx, m, plate, S, scale),
  };
}
