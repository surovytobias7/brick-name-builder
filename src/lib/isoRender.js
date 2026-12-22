// Canvas renderer that draws bricks the way printed building instructions do:
// a fixed isometric-style camera, flat shaded faces, dark outlines and round studs.
// World units are studs; a brick is 1.2 studs tall, a plate 0.4.
import { COLORS } from './layout.js';
import { DESIGN_COLORS } from '../designs/data.js';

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

/** Height (in studs) of each decoration of the ready-made designs. */
const DECO_H = { heart: 0.32, flower: 0.6, sunflower: 0.75, bouquet: 1.9, stalk: 2.4, dial: 1.3 };

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/**
 * Convert layout pieces into boxes. Flat plates lie on the baseplate; bricks stack in layers.
 * Layout `y` runs from the back of the baseplate to the front, so depth = plateDepth - y - h.
 */
export function piecesToBoxes(pieces, plateDepth, { offsetX = 0 } = {}) {
  return pieces.map((p) => {
    const box = { x: offsetX + p.x, w: p.w, d: plateDepth - p.y - p.h, dep: p.h, color: p.color };
    if (p.kind === 'deco') return { ...box, y: PLATE_H + p.z * BRICK_H, ht: DECO_H[p.shape] ?? PLATE_H, shape: p.shape, dir: p.dir ?? 1 };
    const tall = p.kind === 'brick' ? BRICK_H : PLATE_H;
    const y0 = PLATE_H + (p.kind === 'brick' ? p.z * BRICK_H : 0);
    return { ...box, y: y0, ht: tall };
  });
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

/** A small flower (1x1 round plate with a flower edge) seen from above. */
function drawSmallFlower(ctx, s, ox, oy, x, y, d, color) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    drawDisc(ctx, s, ox, oy, x + Math.cos(a) * 0.26, y, d + Math.sin(a) * 0.26, 0.2, 0.3, color);
  }
  drawDisc(ctx, s, ox, oy, x, y, d, 0.3, 0.32, color);
  drawDisc(ctx, s, ox, oy, x, y + 0.32, d, 0.2, 0.16, color);
  ctx.fillStyle = PIECE_COLORS.stemgreen;
  flatCircle(ctx, s, ox, oy, x, y + 0.48, d, 0.09);
  ctx.fill();
}

/** Decorations of the ready-made designs, drawn as simple printed-manual shapes. */
function drawDeco(ctx, b, s, ox, oy, line) {
  ctx.lineWidth = line;
  ctx.strokeStyle = 'rgba(20,20,20,0.85)';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const base = PIECE_COLORS[b.color] ?? b.color;
  const x = b.x + b.w / 2;
  const d = b.d + b.dep / 2;
  const y = b.y;
  const S = (wx, wy, wd) => {
    const [sx, sy] = project(wx, wy, wd);
    return [ox + sx * s, oy + sy * s];
  };
  if (b.shape === 'heart') {
    const outline = (yy) => {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * Math.PI * 2;
        const hx = (16 * Math.sin(t) ** 3) / 27;
        const hd = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 27;
        const [px, py] = S(x + hx, yy, d + hd + 0.05);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    ctx.fillStyle = shade(base, 0.75);
    outline(y);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shade(base, 1.05);
    outline(y + b.ht);
    ctx.fill();
    ctx.stroke();
  } else if (b.shape === 'flower') {
    drawSmallFlower(ctx, s, ox, oy, x, y, d, b.color);
  } else if (b.shape === 'sunflower') {
    for (const a of [0.5, 2.6, 4.6]) {
      ctx.fillStyle = shade(PIECE_COLORS.leafgreen, 1);
      const [px, py] = S(x + Math.cos(a) * 0.55, y + 0.12, d + Math.sin(a) * 0.55);
      ctx.beginPath();
      ctx.ellipse(px, py, 0.36 * s, 0.2 * s, -a * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      drawDisc(ctx, s, ox, oy, x + Math.cos(a) * 0.48, y + 0.25, d + Math.sin(a) * 0.48, 0.2, 0.14, b.color);
    }
    drawDisc(ctx, s, ox, oy, x, y + 0.25, d, 0.5, 0.2, b.color);
    drawDisc(ctx, s, ox, oy, x, y + 0.45, d, 0.3, 0.2, '#f0a91a');
    ctx.fillStyle = '#7a5a12';
    flatCircle(ctx, s, ox, oy, x, y + 0.65, d, 0.15);
    ctx.fill();
  } else if (b.shape === 'bouquet') {
    drawDisc(ctx, s, ox, oy, x, y, d, 0.3, 0.4, 'stemgreen');
    const spots = [
      [0.0, 1.55, 0.15], [0.62, 1.3, 0.4], [-0.62, 1.3, 0.4],
      [0.75, 0.95, -0.45], [-0.75, 0.95, -0.45], [0.05, 1.05, -0.7],
    ].sort((p, q) => q[2] - p[2]); // back (larger d) first
    const [bx, by] = S(x, y + 0.4, d);
    for (const [fx, fy, fd] of spots) {
      const [tx, ty] = S(x + fx, y + fy - 0.1, d + fd);
      ctx.strokeStyle = PIECE_COLORS.stemgreen;
      ctx.lineWidth = Math.max(1, 0.12 * s);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.lineWidth = line;
      ctx.strokeStyle = 'rgba(20,20,20,0.85)';
      drawSmallFlower(ctx, s, ox, oy, x + fx, y + fy - 0.1, d + fd, b.color);
    }
  } else if (b.shape === 'stalk') {
    drawDisc(ctx, s, ox, oy, x, y, d, 0.36, 0.4, b.color);
    const dir = b.dir ?? 1;
    const pts = [[0, 0.4], [0, 1.95]];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI - (i / 16) * Math.PI * 1.25;
      pts.push([dir * (0.34 + Math.cos(a) * 0.34), 1.95 + Math.sin(a) * 0.34]);
    }
    const path = () => {
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        const [sx, sy] = S(x + px, y + py, d);
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      });
    };
    ctx.lineWidth = 0.3 * s + line * 2;
    path();
    ctx.stroke();
    ctx.lineWidth = 0.3 * s;
    ctx.strokeStyle = shade(base, 1);
    path();
    ctx.stroke();
    ctx.lineWidth = line;
    ctx.strokeStyle = 'rgba(20,20,20,0.85)';
  } else if (b.shape === 'dial') {
    drawDisc(ctx, s, ox, oy, x, y, d, 0.98, 0.32, b.color);
    const [px, py] = S(x, y + 0.32, d);
    const [qx, qy] = S(x, y + 0.85, d);
    ctx.lineWidth = Math.max(1, 0.16 * s);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(qx, qy);
    ctx.stroke();
    ctx.lineWidth = line;
    ctx.fillStyle = PIECE_COLORS.black;
    ctx.beginPath();
    ctx.ellipse(qx, qy, 0.45 * s, 0.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PIECE_COLORS.silver;
    ctx.beginPath();
    ctx.ellipse(qx, qy + 0.03 * s, 0.34 * s, 0.3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PIECE_COLORS.red;
    ctx.beginPath();
    ctx.moveTo(qx, qy);
    ctx.lineTo(qx + 0.2 * s, qy - 0.12 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20,20,20,0.85)';
  }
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
    const size = item.shape === 'dial' ? 2 : 1;
    return { x: 0, w: size, d: 0, dep: size, y: 0, ht: DECO_H[item.shape] ?? PLATE_H, color: item.color, shape: item.shape, dir: 1 };
  }
  if (item.kind === 'baseplate') {
    const color = PIECE_COLORS[item.color] ? item.color : 'baseplate';
    return { x: 0, w: b, d: 0, dep: a, y: 0, ht: PLATE_H, color, round: Boolean(item.round) };
  }
  const ht = item.kind === 'brick' ? BRICK_H : PLATE_H;
  return { x: 0, w: b, d: 0, dep: a, y: 0, ht, color: item.color };
}
