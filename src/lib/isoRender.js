// Canvas renderer that draws bricks the way printed building instructions do:
// a fixed isometric-style camera, flat shaded faces, dark outlines and round studs.
// World units are studs; a brick is 1.2 studs tall, a plate 0.4.
import { COLORS } from './layout.js';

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

export const PIECE_COLORS = { ...COLORS, baseplate: '#a0a5a9', ghost: '#d9dde1' };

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
    const tall = p.kind === 'brick' ? BRICK_H : PLATE_H;
    const y0 = PLATE_H + (p.kind === 'brick' ? p.z * BRICK_H : 0);
    return { x: offsetX + p.x, w: p.w, d: plateDepth - p.y - p.h, dep: p.h, y: y0, ht: tall, color: p.color };
  });
}

export function baseplateBox(w, depth, offsetX = 0) {
  return { x: offsetX, w, d: 0, dep: depth, y: 0, ht: PLATE_H, color: 'baseplate' };
}

/** Boxes for a plate object, which may be several baseplates joined edge to edge. */
export function baseplateBoxes(plate, offsetX = 0) {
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
  const [ux, uy] = [AX[0] * STUD_R * s, AX[1] * STUD_R * s];
  const [vx, vy] = [AD[0] * STUD_R * s, AD[1] * STUD_R * s];
  const halfW = Math.sqrt(ux * ux + vx * vx);
  const top = y + ht;
  for (let dd = dep - 1; dd >= 0; dd--) {
    for (let xx = 0; xx < w; xx++) {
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
 */
export function renderBoxes(boxes, { width, height, scale, pad = 12, background = null, lineScale = 1, frame = null } = {}) {
  const bounds = sceneBounds(frame ?? boxes);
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

  const plates = boxes.filter((b) => b.color === 'baseplate');
  const pieces = boxes.filter((b) => b.color !== 'baseplate');
  if (plates.length) {
    const key = JSON.stringify([cw, ch, s, ox, oy, line, background, plates.map((b) => [b.x, b.w, b.d, b.dep])]);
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
  return canvas;
}

/** A single loose piece, as drawn in a parts callout. */
export function pieceBox(item) {
  const [a, b] = item.dims.split('x').map(Number);
  if (item.kind === 'baseplate') return { x: 0, w: b, d: 0, dep: a, y: 0, ht: PLATE_H, color: 'baseplate' };
  const ht = item.kind === 'brick' ? BRICK_H : PLATE_H;
  return { x: 0, w: b, d: 0, dep: a, y: 0, ht, color: item.color };
}
