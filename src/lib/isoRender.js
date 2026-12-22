// Canvas renderer that draws bricks the way printed building instructions do:
// a fixed isometric-style camera, flat shaded faces, dark outlines and round studs.
// World units are studs; a brick is 1.2 studs tall, a plate 0.4.
import { COLORS } from './layout.js';
import { DESIGN_COLORS } from '../designs/data.js';
import { FLOWER_SINK, FRONT_ANGLE, STEM_LIFT, STEM_NECK, STEM_TIPS, TAP_FACE, TAP_HEAD, buildStages, isBuilt } from './decoParts.js';

export const BRICK_H = 1.2;
export const PLATE_H = 0.4;
const STUD_R = 0.3;
const STUD_H = 0.18;

const A = (22 * Math.PI) / 180; // x axis: down-right
const B = (36 * Math.PI) / 180; // depth axis: up-right (going away)
const K = 0.85; // depth foreshortening
const AX = [Math.cos(A), Math.sin(A)];
const AD = [Math.cos(B) * K, -Math.sin(B) * K];

/** World (x right, y up, d away from viewer) → unscaled screen coords. */
export function project(x, y, d) {
  return [x * AX[0] + d * AD[0], x * AX[1] + d * AD[1] - y];
}

export const PIECE_COLORS = { ...COLORS, ...DESIGN_COLORS, baseplate: '#a0a5a9', ghost: '#d9dde1' };

/** Height (in studs) of each decoration of the ready-made designs, and of their loose pieces. */
const DECO_H = {
  heart: 0.32, flower: 0.56, sunflower: 0.76, bouquet: 2.2, stalk: 2.4, dial: 1.85,
  roundplate: 0.58, stem: 1.65, leaves: 0.54, bigflower: 0.4, studtile: 0.56, tap: 1.35, gauge: 1,
};

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/**
 * Convert layout pieces into boxes. Flat plates lie on the baseplate; bricks stack in layers.
 * Layout `y` runs from the back of the baseplate to the front, so depth = plateDepth - y - h.
 * The loose pieces of one decoration (decoParts.js) become one box, which draws them in order.
 */
export function piecesToBoxes(pieces, plateDepth, { offsetX = 0 } = {}) {
  const loose = new Map();
  for (const p of pieces) if (p.of) loose.set(p.of, [...(loose.get(p.of) ?? []), p]);
  const groups = [...loose].map(([of, parts]) => {
    const { x, y, z, span, color } = parts[0];
    return { x: offsetX + x, w: span, d: plateDepth - y - span, dep: span, y: PLATE_H + z * BRICK_H, ht: DECO_H[of], color, shape: of, parts };
  });
  const boxes = pieces.filter((p) => !p.of).map((p) => {
    const box = { x: offsetX + p.x, w: p.w, d: plateDepth - p.y - p.h, dep: p.h, color: p.color };
    if (p.kind === 'deco') return { ...box, y: PLATE_H + p.z * BRICK_H, ht: DECO_H[p.shape] ?? PLATE_H, shape: p.shape, dir: p.dir ?? 1 };
    const tall = p.kind === 'brick' ? BRICK_H : PLATE_H;
    const y0 = PLATE_H + (p.kind === 'brick' ? p.z * BRICK_H : 0);
    return { ...box, y: y0, ht: tall };
  });
  return [...boxes, ...groups];
}

export function baseplateBox(w, depth, offsetX = 0) {
  return { x: offsetX, w, d: 0, dep: depth, y: 0, ht: PLATE_H, color: 'baseplate' };
}

/** Studs a round plate has (the circle of an 8x8 round plate: 4, 6, 8, 8, 8, 8, 6, 4 per row). */
function roundStud(x, d, size) {
  const c = (size - 1) / 2;
  return (x - c) ** 2 + (d - c) ** 2 <= (size / 2 - 0.05) ** 2;
}

/**
 * Boxes for a plate object, which may be several baseplates joined edge to edge, or
 * (ready-made designs) a list of coloured, possibly round, plates in `plate.bases`.
 */
export function baseplateBoxes(plate, offsetX = 0) {
  if (plate.bases) {
    return plate.bases.map((b) => ({ x: offsetX + b.x, w: b.w, d: plate.h - b.y - b.h, dep: b.h, y: 0, ht: PLATE_H, color: b.color, base: true, round: b.shape === 'round' }));
  }
  const n = plate.segments ?? 1;
  const segW = plate.w / n;
  return Array.from({ length: n }, (_, i) => baseplateBox(segW, plate.h, offsetX + i * segW));
}

function boxBounds(b) {
  if (b.shape) return decoBounds(b);
  const xs = [];
  const ys = [];
  for (const x of [b.x, b.x + b.w])
    for (const d of [b.d, b.d + b.dep])
      for (const y of [b.y, b.y + b.ht + STUD_H]) {
        const [sx, sy] = project(x, y, d);
        xs.push(sx);
        ys.push(sy);
      }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** Painter's order via pairwise "is behind" tests between screen-overlapping boxes. */
function sortBoxes(boxes) {
  const n = boxes.length;
  const bounds = boxes.map(boxBounds);
  const behind = (a, b) => {
    // true when a must be drawn before b
    if (a.x + a.w <= b.x) return true; // a further left (x grows towards the viewer)
    if (b.x + b.w <= a.x) return false;
    if (a.d >= b.d + b.dep) return true; // a further back
    if (b.d >= a.d + a.dep) return false;
    if (a.y + a.ht <= b.y) return true; // a lower
    if (b.y + b.ht <= a.y) return false;
    return false;
  };
  const edges = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const p = bounds[i];
      const q = bounds[j];
      if (p.maxX <= q.minX || q.maxX <= p.minX || p.maxY <= q.minY || q.maxY <= p.minY) continue;
      if (behind(boxes[i], boxes[j])) {
        edges[i].push(j);
        indeg[j]++;
      } else if (behind(boxes[j], boxes[i])) {
        edges[j].push(i);
        indeg[i]++;
      }
    }
  }
  // Kahn's algorithm; ties broken by a simple depth heuristic for stability.
  const key = (b) => -b.d * 4 + b.y + b.x * 0.01;
  const ready = boxes.map((_, i) => i).filter((i) => indeg[i] === 0);
  const out = [];
  const done = new Array(n).fill(false);
  while (out.length < n) {
    if (!ready.length) {
      // Cycle (should not happen for non-overlapping boxes): take the first remaining.
      ready.push(boxes.findIndex((_, i) => !done[i]));
    }
    ready.sort((i, j) => key(boxes[i]) - key(boxes[j]));
    const i = ready.shift();
    if (done[i]) continue;
    done[i] = true;
    out.push(boxes[i]);
    for (const j of edges[i]) if (--indeg[j] === 0) ready.push(j);
  }
  return out;
}

export function sceneBounds(boxes) {
  return boxes.map(boxBounds).reduce(
    (a, b) => ({ minX: Math.min(a.minX, b.minX), maxX: Math.max(a.maxX, b.maxX), minY: Math.min(a.minY, b.minY), maxY: Math.max(a.maxY, b.maxY) }),
    { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
  );
}

function drawBox(ctx, b, s, ox, oy, line) {
  if (b.shape) return drawDeco(ctx, b, s, ox, oy, line);
  if (b.round) return drawRound(ctx, b, s, ox, oy, line);
  const base = PIECE_COLORS[b.color] ?? b.color;
  const P = (x, y, d) => {
    const [sx, sy] = project(x, y, d);
    return [ox + sx * s, oy + sy * s];
  };
  const poly = (pts, fill) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  const { x, w, d, dep, y, ht } = b;
  ctx.lineWidth = line;
  ctx.strokeStyle = 'rgba(20,20,20,0.85)';
  ctx.lineJoin = 'round';
  // Right end, front face, top.
  poly([P(x + w, y, d), P(x + w, y, d + dep), P(x + w, y + ht, d + dep), P(x + w, y + ht, d)], shade(base, 0.68));
  poly([P(x, y, d), P(x + w, y, d), P(x + w, y + ht, d), P(x, y + ht, d)], shade(base, 0.86));
  poly([P(x, y + ht, d), P(x + w, y + ht, d), P(x + w, y + ht, d + dep), P(x, y + ht, d + dep)], shade(base, 1.06));

  // Studs, back row first so front studs overlap them.
  drawStuds(ctx, b, s, ox, oy, base, () => true);
}

/** Round studs on top of a box, back row first; `has(x, d)` skips studs a round plate lacks. */
function drawStuds(ctx, b, s, ox, oy, base, has) {
  const P = (x, y, d) => {
    const [sx, sy] = project(x, y, d);
    return [ox + sx * s, oy + sy * s];
  };
  const { x, w, d, dep, y, ht } = b;
  const [ux, uy] = [AX[0] * STUD_R * s, AX[1] * STUD_R * s];
  const [vx, vy] = [AD[0] * STUD_R * s, AD[1] * STUD_R * s];
  const halfW = Math.sqrt(ux * ux + vx * vx);
  const top = y + ht;
  for (let dd = dep - 1; dd >= 0; dd--) {
    for (let xx = 0; xx < w; xx++) {
      if (!has(xx, dd)) continue;
      const [cx, cy] = P(x + xx + 0.5, top, d + dd + 0.5);
      const h = STUD_H * s;
      const ellipse = (cyy) => {
        ctx.save();
        ctx.transform(ux, uy, vx, vy, cx, cyy);
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.restore();
      };
      ctx.fillStyle = shade(base, 0.78);
      ellipse(cy);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(cx - halfW, cy - h, halfW * 2, h);
      ctx.beginPath();
      ctx.moveTo(cx - halfW, cy - h);
      ctx.lineTo(cx - halfW, cy);
      ctx.moveTo(cx + halfW, cy - h);
      ctx.lineTo(cx + halfW, cy);
      ctx.stroke();
      ctx.fillStyle = shade(base, 1.12);
      ellipse(cy - h);
      ctx.fill();
      ctx.stroke();
    }
  }
}

/** Ellipse path of a horizontal circle (radius r studs) centred on the world point (x, y, d). */
function flatCircle(ctx, s, ox, oy, x, y, d, r) {
  const [sx, sy] = project(x, y, d);
  ctx.save();
  ctx.transform(AX[0] * r * s, AX[1] * r * s, AD[0] * r * s, AD[1] * r * s, ox + sx * s, oy + sy * s);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.restore();
}

/** A horizontal disc of thickness `ht` (round plates, tiles, flower parts). */
function drawDisc(ctx, s, ox, oy, x, y, d, r, ht, color) {
  const base = PIECE_COLORS[color] ?? color;
  const n = 48;
  const P = (a, yy) => {
    const [sx, sy] = project(x + Math.cos(a) * r, yy, d + Math.sin(a) * r);
    return [ox + sx * s, oy + sy * s];
  };
  ctx.fillStyle = shade(base, 0.72);
  flatCircle(ctx, s, ox, oy, x, y, d, r);
  ctx.fill();
  ctx.stroke();
  // Side band, as thin quads between the bottom and top rims.
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const q = [P(a0, y), P(a1, y), P(a1, y + ht), P(a0, y + ht)];
    ctx.beginPath();
    q.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = shade(base, 1.06);
  flatCircle(ctx, s, ox, oy, x, y + ht, d, r);
  ctx.fill();
  ctx.stroke();
}

/** A round plate: a disc with studs only where the circle has them. */
function drawRound(ctx, b, s, ox, oy, line) {
  const base = PIECE_COLORS[b.color] ?? b.color;
  ctx.lineWidth = line;
  ctx.strokeStyle = 'rgba(20,20,20,0.85)';
  ctx.lineJoin = 'round';
  drawDisc(ctx, s, ox, oy, b.x + b.w / 2, b.y, b.d + b.dep / 2, b.w / 2, b.ht, b.color);
  drawStuds(ctx, b, s, ox, oy, base, (xx, dd) => roundStud(xx, dd, b.w));
}

/* ---- Decorations: every shape is built from `prism`, which only uses moveTo and lineTo ---- */

const OUTLINE = 'rgba(20,20,20,0.85)';
const UP = [0, 1, 0];
const FRONT = [0, 0, -1];
/** Direction from the scene to the viewer, [x, y, d]. */
const VIEW = [AD[0] / AX[0], (AD[0] / AX[0]) * AX[1] - AD[1], -1];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Point `t` studs from `p` along `n`. */
const along = (p, n, t) => [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t];

/** Two directions across `n`: the first runs to the right, the second away from the viewer (or up). */
function across(n) {
  const len = Math.hypot(1 - n[0] * n[0], n[0] * n[1], n[0] * n[2]);
  if (len < 0.2) return [[0, 1, 0], [0, 0, 1]];
  const u = [(1 - n[0] * n[0]) / len, (-n[0] * n[1]) / len, (-n[0] * n[2]) / len];
  return [u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]].map((c) => -c)];
}

/** Outlines in studs: a circle, and the edge of a small flower with its five round petals. */
const ring = (r, n = 40) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r]);
const PETALS = Array.from({ length: 80 }, (_, i) => {
  const a = (i / 80) * 2 * Math.PI;
  const r = 0.36 + 0.15 * Math.sqrt(Math.abs(Math.cos(a * 2.5 + 0.6)));
  return [Math.cos(a) * r, Math.sin(a) * r];
});

/** Drawing tools for one decoration on a canvas. */
function decoPen(ctx, s, ox, oy, line) {
  const S = ([x, y, d]) => {
    const [sx, sy] = project(x, y, d);
    return [ox + sx * s, oy + sy * s];
  };
  const trace = (pts, close = true) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    if (close) ctx.closePath();
  };
  const flat = (pts, at, n) => {
    const [u, v] = across(n);
    return pts.map(([a, b]) => S([0, 1, 2].map((k) => at[k] + u[k] * a + v[k] * b)));
  };
  /** A flat outline (hole, print) on a face that points along `n`. */
  const face = (pts, at, n, fill) => {
    trace(flat(pts, at, n));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  /** A straight piece with the outline `pts`, `len` studs long from `at` along `n`. */
  const prism = (pts, at, n, len, color, top = 1.06, side = 0.76) => {
    const base = PIECE_COLORS[color] ?? color;
    const p = flat(pts, at, n);
    const q = flat(pts, along(at, n, len), n);
    const quads = p.map((_, i) => [p[i], p[(i + 1) % p.length], q[(i + 1) % p.length], q[i]]);
    // The dark edge first, twice as wide; the faces then cover its inner half.
    ctx.lineWidth = line * 2;
    ctx.strokeStyle = OUTLINE;
    for (const shape of [p, q, ...quads]) {
      trace(shape);
      ctx.stroke();
    }
    ctx.fillStyle = shade(base, side);
    ctx.strokeStyle = shade(base, side);
    ctx.lineWidth = Math.min(line, 0.6);
    for (const shape of [p, ...quads]) {
      trace(shape);
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = line;
    ctx.strokeStyle = OUTLINE;
    ctx.fillStyle = shade(base, top);
    trace(dot(n, VIEW) >= 0 ? q : p);
    ctx.fill();
    ctx.stroke();
  };
  /** A round bar from one point to another. */
  const bar = (from, to, r, color, top, side) => {
    const v = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const len = Math.hypot(...v);
    prism(ring(r, 16), from, v.map((c) => c / len), len, color, top, side);
  };
  /** A stud with a hole in it, as on all these small pieces. */
  const stud = (at, n, color, hole) => {
    prism(ring(0.3), at, n, STUD_H, color, 1.12);
    face(ring(0.15, 24), along(at, n, STUD_H), n, hole ?? shade(PIECE_COLORS[color] ?? color, 0.5));
  };
  /** A dashed line from a floating piece to its place, with an arrow at the place. */
  const guide = (place, piece) => {
    const [ax, ay] = S(place);
    const [bx, by] = S(piece);
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 0.12 * s) return;
    const [ex, ey] = [(bx - ax) / len, (by - ay) / len];
    const head = Math.min(0.17 * s, len * 0.5);
    ctx.strokeStyle = GUIDE;
    ctx.fillStyle = GUIDE;
    ctx.lineWidth = Math.max(line * 1.3, 0.035 * s);
    ctx.setLineDash([0.1 * s, 0.08 * s]);
    trace([[bx, by], [ax + ex * head, ay + ey * head]], false);
    ctx.stroke();
    ctx.setLineDash([]);
    trace([[ax, ay], [ax + ex * head - ey * head * 0.5, ay + ey * head + ex * head * 0.5], [ax + ex * head + ey * head * 0.5, ay + ey * head - ex * head * 0.5]]);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = line;
  };
  return { ctx, s, line, S, trace, face, prism, bar, stud, guide };
}

const GUIDE = '#d0342c';

/** The loose pieces, each drawn with its foot at `at`. */
const LOOSE = {
  // The stem green is nearly black: lighter faces keep the shape of its pieces readable.
  roundplate({ prism, face }, at, color) {
    prism(ring(0.4), at, UP, 0.2, color, 1.5, 1.05);
    prism(ring(0.5), along(at, UP, 0.2), UP, 0.2, color, 1.5, 1.05);
    prism(ring(0.3), along(at, UP, 0.4), UP, STUD_H, color, 1.75, 1.15);
    face(ring(0.17, 24), along(at, UP, 0.4 + STUD_H), UP, '#0c1f18');
  },
  leaves({ ctx, prism, stud, trace, S }, at, color) {
    const side = Array.from({ length: 13 }, (_, i) => [0.25 + (i / 12) * 1, 0.36 * Math.sin(Math.PI * (i / 12) ** 0.8) ** 0.8]);
    const outline = [...side, ...[...side].reverse().map(([r, w]) => [r, -w])];
    for (const turn of [1.08, -1.08, 0]) {
      const [c, si] = [Math.cos(FRONT_ANGLE + turn), Math.sin(FRONT_ANGLE + turn)];
      const P = ([r, w]) => [r * c - w * si, r * si + w * c];
      prism(outline.map(P), along(at, UP, 0.04), UP, 0.12, color, 1.02);
      trace([[0.5, 0], [1.1, 0]].map(P).map(([x, d]) => S([at[0] + x, at[1] + 0.16, at[2] + d])), false);
      ctx.stroke();
    }
    prism(ring(0.44), at, UP, 0.36, color);
    stud(along(at, UP, 0.36), UP, color);
  },
  bigflower({ ctx, prism, stud, trace, S }, at, color) {
    const petals = (turn, r, y, light) => {
      const nearness = (a) => Math.cos(a) * VIEW[0] - Math.sin(a);
      const turns = Array.from({ length: 11 }, (_, i) => ((i + turn) / 11) * 2 * Math.PI).sort((a, b) => nearness(a) - nearness(b));
      const half = [[0.2, 0.08, 0], [0.42, 0.15, 0.02], [0.62, 0.16, 0.05], [0.8, 0.09, 0.1]];
      for (const a of turns) {
        const P = ([rr, w, up]) => S([at[0] + r * (rr * Math.cos(a) - w * Math.sin(a)), at[1] + y + up, at[2] + r * (rr * Math.sin(a) + w * Math.cos(a))]);
        trace([...half, [0.9, 0, 0.13], ...[...half].reverse().map(([rr, w, up]) => [rr, -w, up])].map(P));
        ctx.fillStyle = shade(PIECE_COLORS[color] ?? color, light);
        ctx.fill();
        ctx.stroke();
      }
    };
    prism(ring(0.36), at, UP, 0.14, color, 1, 0.7);
    petals(0.5, 0.98, 0.08, 0.86);
    petals(0, 0.94, 0.15, 1.05);
    prism(ring(0.38), along(at, UP, 0.12), UP, 0.1, color);
    stud(along(at, UP, 0.22), UP, color);
  },
  studtile({ prism, stud }, at, color) {
    prism(ring(0.97, 64), at, UP, 0.38, color);
    stud(along(at, UP, 0.38), UP, color);
  },
  tap({ prism, bar, face }, at, color, { seated }) {
    const head = along(at, UP, TAP_HEAD);
    bar(along(at, UP, seated ? 0.16 : 0), along(at, UP, TAP_HEAD - 0.2), 0.14, color, 1.5, 1.15);
    prism(ring(0.3), along(head, FRONT, -0.24), FRONT, 0.3, color, 1.4, 1.1);
    prism(ring(0.4), head, FRONT, TAP_FACE, color, 1.6, 1.15);
    face(ring(0.24, 30), along(head, FRONT, TAP_FACE), FRONT, shade(PIECE_COLORS[color] ?? color, 0.7));
  },
  /** A round 1x1 tile with a printed gauge; `at` is the middle of its back. */
  gauge({ ctx, s, line, prism, face, trace, S }, at, color) {
    prism(ring(0.5, 48), at, FRONT, 0.36, color, 1.35, 0.95);
    const front = along(at, FRONT, 0.36);
    face(ring(0.41, 48), front, FRONT, '#15191d');
    const P = (r, deg) => S([front[0] + r * Math.cos((deg * Math.PI) / 180), front[1] + r * Math.sin((deg * Math.PI) / 180), front[2]]);
    ctx.lineWidth = Math.max(line * 0.8, 0.035 * s);
    for (let i = 0; i <= 10; i++) {
      const deg = 225 - i * 27;
      ctx.strokeStyle = i > 8 ? '#e2483d' : '#ffffff';
      trace([P(0.27, deg), P(0.36, deg)], false);
      ctx.stroke();
    }
    ctx.strokeStyle = '#e2483d';
    ctx.lineWidth = Math.max(line, 0.06 * s);
    trace([P(0.08, 225), P(0.24, 45)], false);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = line;
  },
};

/**
 * Drawing jobs of one loose piece whose foot is at `at`: [{ depth, draw }], a larger depth
 * is nearer to the viewer. `seated` leaves out what the piece below hides.
 */
function partJobs(pen, shape, color, at, { axis: n = UP, seated = false } = {}) {
  if (shape === 'flower') {
    const draw = () => {
      pen.prism(ring(0.36), at, n, 0.2, color, 1, 0.7);
      pen.prism(PETALS, along(at, n, 0.18), n, 0.2, color);
      pen.stud(along(at, n, 0.38), n, color, seated ? shade(PIECE_COLORS.stemgreen, 1.2) : undefined);
    };
    return [{ depth: dot(along(at, n, 0.3), VIEW), draw }];
  }
  if (shape === 'stem') {
    const neck = along(at, UP, STEM_NECK - STEM_LIFT);
    const middle = () => {
      pen.bar(along(at, UP, seated ? 0.36 : 0), neck, 0.15, color, 1.5, 1.2);
      pen.prism(ring(0.22, 24), along(neck, UP, -0.1), UP, 0.2, color, 1.6, 1.2);
    };
    // Arms that point away from the viewer go behind the neck, the others in front of it.
    const arms = STEM_TIPS.map(([x, y, d]) => {
      const v = [x, y - STEM_NECK, d];
      const [from, thin, tip] = [0.12, 0.72, 1].map((t) => along(neck, v, t));
      const draw = () => {
        pen.bar(from, thin, 0.085, color, 1.5, 1.25);
        pen.bar(thin, tip, 0.055, color, 1.7, 1.45);
      };
      return { depth: dot(along(neck, v, 0.5), VIEW), draw };
    });
    return [{ depth: dot(neck, VIEW), draw: middle }, ...arms];
  }
  return [{ depth: dot(at, VIEW), draw: () => LOOSE[shape]?.(pen, at, color, { seated }) }];
}

const drawJobs = (jobs) => jobs.sort((a, b) => a.depth - b.depth).forEach((j) => j.draw());

/** The pieces of one decoration, each in (or floating by) its place; `c` is the middle of its foot. */
function drawParts(pen, parts, c) {
  const jobs = parts.flatMap((p, i) => {
    const seat = [c[0] + p.dx, c[1] + p.lift, c[2] + p.dd];
    const at = along(seat, p.pull, p.raise);
    const own = partJobs(pen, p.shape, p.color, at, { axis: p.axis, seated: i > 0 && !p.raise });
    // Pieces stand on one another in list order; only a bouquet's arms and flowers mix by depth.
    if (p.of !== 'bouquet' || i === 0) own.forEach((j) => (j.depth = (i - 1) * 1000));
    if (p.shape === 'flower' && !p.raise) {
      // A flower hides the tip of its own arm.
      const tip = along(seat, p.axis, FLOWER_SINK);
      const arm = (dot(tip, VIEW) + dot(along(c, UP, STEM_NECK), VIEW)) / 2;
      own[0].depth = Math.max(own[0].depth, arm + 0.001);
    }
    if (!p.raise) return own;
    // The arrow points at the stud (or arm) the piece goes on.
    const place = p.shape === 'stem' ? along(c, UP, 0.4 + STUD_H) : p.shape === 'flower' ? along(seat, p.axis, FLOWER_SINK) : p.shape === 'gauge' ? seat : along(seat, UP, STUD_H);
    return [{ depth: Math.min(...own.map((j) => j.depth)) - 0.001, draw: () => pen.guide(place, at) }, ...own];
  });
  drawJobs(jobs);
}

/** Decorations of the ready-made designs and their loose pieces, drawn as simple printed-manual shapes. */
function drawDeco(ctx, b, s, ox, oy, line) {
  ctx.lineWidth = line;
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const base = PIECE_COLORS[b.color] ?? b.color;
  const pen = decoPen(ctx, s, ox, oy, line);
  const at = [b.x + b.w / 2, b.y, b.d + b.dep / 2];
  if (b.parts) {
    drawParts(pen, b.parts, at);
  } else if (isBuilt(b.shape)) {
    drawParts(pen, buildStages(b.shape, b.color).flat(), at);
  } else if (b.shape === 'heart') {
    const outline = Array.from({ length: 40 }, (_, i) => {
      const t = (i / 40) * Math.PI * 2;
      return [(16 * Math.sin(t) ** 3) / 27, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 27 + 0.05];
    });
    pen.prism(outline, at, UP, b.ht, b.color, 1.05, 0.75);
  } else if (b.shape === 'stalk') {
    pen.prism(ring(0.36), at, UP, 0.4, b.color);
    const dir = b.dir ?? 1;
    const pts = [[0, 0.4], [0, 1.95]];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI - (i / 16) * Math.PI * 1.25;
      pts.push([dir * (0.34 + Math.cos(a) * 0.34), 1.95 + Math.sin(a) * 0.34]);
    }
    const path = pts.map(([px, py]) => pen.S([at[0] + px, at[1] + py, at[2]]));
    ctx.lineWidth = 0.3 * s + line * 2;
    pen.trace(path, false);
    ctx.stroke();
    ctx.lineWidth = 0.3 * s;
    ctx.strokeStyle = shade(base, 1);
    pen.trace(path, false);
    ctx.stroke();
    ctx.lineWidth = line;
    ctx.strokeStyle = OUTLINE;
  } else {
    // A loose piece standing alone; the gauge stands on its edge, face to the front.
    drawJobs(partJobs(pen, b.shape, b.color, b.shape === 'gauge' ? [at[0], at[1] + 0.5, at[2] + 0.18] : at));
  }
}

/** Screen area (in studs) a decoration really covers, found by drawing it without a canvas. */
function decoBounds(b) {
  const r = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  const add = (x, y) => {
    r.minX = Math.min(r.minX, x);
    r.maxX = Math.max(r.maxX, x);
    r.minY = Math.min(r.minY, y);
    r.maxY = Math.max(r.maxY, y);
  };
  const none = () => {};
  const ruler = { moveTo: add, lineTo: add, beginPath: none, closePath: none, fill: none, stroke: none, setLineDash: none };
  drawDeco(ruler, b, 1, 0, 0, 0);
  // Room for pieces that float in one of the steps, so every step has the same frame.
  if (b.parts) drawDeco(ruler, { ...b, parts: b.parts.map((p) => ({ ...p, raise: p.room })) }, 1, 0, 0, 0);
  const pad = b.shape === 'stalk' ? 0.16 : 0.03; // half the width of the stalk, or of an outline
  return { minX: r.minX - pad, maxX: r.maxX + pad, minY: r.minY - pad, maxY: r.maxY + pad };
}

/**
 * Render boxes into a new canvas. Either fit into {width,height} or use a fixed
 * pixel-per-stud `scale` (canvas then sized to the content).
 */
// Baseplates (hundreds of studs) are drawn once per framing and reused: they always sit
// behind and below every piece, so painting them first is always correct.
const baseLayerCache = new Map();
const BASE_LAYER_MAX = 6;

/**
 * Render boxes into a new canvas. Either fit into {width,height} or use a fixed
 * pixel-per-stud `scale` (canvas then sized to the content). `frame` (optional)
 * is the set of boxes used for framing, so a sequence of steps keeps one scale.
 * `overlay` (optional) is drawn on top of everything: { points: [[x, y, d], …] world points
 * that must stay inside the picture, draw(ctx, { S, scale, line }) } where S(x, y, d) gives
 * canvas pixels.
 */
export function renderBoxes(boxes, { width, height, scale, pad = 12, background = null, lineScale = 1, frame = null, overlay = null } = {}) {
  const bounds = sceneBounds(frame ?? boxes);
  for (const [x, y, d] of overlay?.points ?? []) {
    const [sx, sy] = project(x, y, d);
    bounds.minX = Math.min(bounds.minX, sx);
    bounds.maxX = Math.max(bounds.maxX, sx);
    bounds.minY = Math.min(bounds.minY, sy);
    bounds.maxY = Math.max(bounds.maxY, sy);
  }
  const bw = bounds.maxX - bounds.minX;
  const bh = bounds.maxY - bounds.minY;
  const s = scale ?? Math.min((width - pad * 2) / bw, (height - pad * 2) / bh);
  const cw = width ?? Math.ceil(bw * s + pad * 2);
  const ch = height ?? Math.ceil(bh * s + pad * 2);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const ox = (cw - bw * s) / 2 - bounds.minX * s;
  const oy = (ch - bh * s) / 2 - bounds.minY * s;
  const line = Math.max(0.6, Math.min(2.2, s * 0.045)) * lineScale;

  const isBase = (b) => b.base || b.color === 'baseplate';
  const plates = boxes.filter(isBase);
  const pieces = boxes.filter((b) => !isBase(b));
  if (plates.length) {
    const key = JSON.stringify([cw, ch, s, ox, oy, line, background, plates.map((b) => [b.x, b.w, b.d, b.dep, b.color, b.round])]);
    let layer = baseLayerCache.get(key);
    if (!layer) {
      layer = document.createElement('canvas');
      layer.width = cw;
      layer.height = ch;
      const lctx = layer.getContext('2d');
      if (background) {
        lctx.fillStyle = background;
        lctx.fillRect(0, 0, cw, ch);
      }
      for (const b of sortBoxes(plates)) drawBox(lctx, b, s, ox, oy, line);
      if (baseLayerCache.size >= BASE_LAYER_MAX) baseLayerCache.delete(baseLayerCache.keys().next().value);
      baseLayerCache.set(key, layer);
    }
    ctx.drawImage(layer, 0, 0);
  } else if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, cw, ch);
  }
  for (const b of sortBoxes(pieces)) drawBox(ctx, b, s, ox, oy, line);
  overlay?.draw(ctx, {
    S: (x, y, d) => {
      const [sx, sy] = project(x, y, d);
      return [ox + sx * s, oy + sy * s];
    },
    scale: s,
    line,
  });
  return canvas;
}

/** A single loose piece, as drawn in a parts callout. */
export function pieceBox(item) {
  const [a, b] = item.dims.split('x').map(Number);
  if (item.kind === 'deco') {
    return { x: 0, w: b, d: 0, dep: a, y: 0, ht: DECO_H[item.shape] ?? PLATE_H, color: item.color, shape: item.shape, dir: 1 };
  }
  if (item.kind === 'baseplate') {
    const color = PIECE_COLORS[item.color] ? item.color : 'baseplate';
    return { x: 0, w: b, d: 0, dep: a, y: 0, ht: PLATE_H, color, round: Boolean(item.round) };
  }
  const ht = item.kind === 'brick' ? BRICK_H : PLATE_H;
  return { x: 0, w: b, d: 0, dep: a, y: 0, ht, color: item.color };
}
