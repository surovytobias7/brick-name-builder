// Instruction-style pictures of models made of special pieces: a fixed three-quarter
// view from the front, flat bright colours and dark outlines, drawn with one shared
// off-screen WebGL renderer and copied into plain canvases. Browser only.
import * as THREE from 'three';
import { pieceObject } from './partsMesh.js';
import { placement } from './parts.js';
import { PART_SPECS } from './partsModel.js';
import { ALL_COLORS } from './model.js';

/** Viewing direction (from the model towards the camera): front, a little from the left and above. */
const VIEW = new THREE.Vector3(-0.5, 0.62, 1).normalize();

let renderer = null;
function getRenderer() {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  return renderer;
}

const mats = new Map();
function material(color) {
  const hex = ALL_COLORS[color] ?? color;
  // Faces a touch further away, so the outlines on their edges are not drawn broken.
  if (!mats.has(hex)) mats.set(hex, new THREE.MeshLambertMaterial({ color: hex, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  return mats.get(hex);
}
const lineMat = new THREE.LineBasicMaterial({ color: '#1a1a1a' });

/** Outline of the new pieces in a step (`highlight` of renderParts), and its width in studs. */
const NEW_COLOR = '#e8321e';
const NEW_WIDTH = 0.07;
const maskMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const hideMat = new THREE.MeshBasicMaterial({ colorWrite: false });

function canvasOf(source, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  if (source) canvas.getContext('2d').drawImage(source, 0, 0);
  return canvas;
}

/** Draw a coloured line `r` pixels wide around the white areas of `mask` onto `canvas`. */
function outline(canvas, mask, r) {
  const ring = canvasOf(null, canvas.width, canvas.height);
  const g = ring.getContext('2d');
  const n = 24;
  for (let i = 0; i < n; i++) g.drawImage(mask, Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = NEW_COLOR;
  g.fillRect(0, 0, ring.width, ring.height);
  g.globalCompositeOperation = 'destination-out';
  g.drawImage(mask, 0, 0);
  canvas.getContext('2d').drawImage(ring, 0, 0);
}

/** Corners of the pieces' boxes (with room for studs), for framing. */
function corners(parts) {
  const out = [];
  for (const p of parts) {
    const { box } = placement(p);
    for (const x of [box.min[0], box.max[0]])
      for (const y of [box.min[1], box.max[1] + 0.2])
        for (const z of [box.min[2], box.max[2] + 0.2]) out.push(new THREE.Vector3(x, y, z));
  }
  return out;
}

/**
 * Render pieces into a new canvas. Either fit into { width, height } or use a fixed
 * `scale` (pixels per stud; the canvas is then sized to the content). `frame`: the pieces
 * to frame on (defaults to `parts`), so a run of steps keeps one scale and position.
 * `view`: another viewing direction [x, y, z] than the usual three-quarter front view.
 * `highlight`: new pieces (or their ids) among `parts` to outline in colour, where they show.
 */
export function renderParts(parts, { width, height, scale, pad = 12, background = null, frame = null, view = null, highlight = null } = {}) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  camera.position.copy(view ? new THREE.Vector3(...view).normalize() : VIEW).multiplyScalar(100);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const toCamera = camera.matrixWorldInverse;
  const pts = corners(frame ?? parts).map((v) => v.clone().applyMatrix4(toCamera));
  const minX = Math.min(...pts.map((p) => p.x));
  const maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y));
  const maxY = Math.max(...pts.map((p) => p.y));
  const bw = maxX - minX;
  const bh = maxY - minY;
  const s = scale ?? Math.min((width - pad * 2) / bw, (height - pad * 2) / bh);
  const cw = Math.max(1, Math.round(width ?? bw * s + pad * 2));
  const ch = Math.max(1, Math.round(height ?? bh * s + pad * 2));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  Object.assign(camera, { left: cx - cw / 2 / s, right: cx + cw / 2 / s, top: cy + ch / 2 / s, bottom: cy - ch / 2 / s });
  camera.updateProjectionMatrix();

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight('#ffffff', 1.9));
  const key = new THREE.DirectionalLight('#ffffff', 1.5);
  key.position.set(-0.8, 1.4, 0.9);
  const fill = new THREE.DirectionalLight('#ffffff', 0.45);
  fill.position.set(1, 0.3, 0.6);
  scene.add(key, fill);
  for (const p of parts) scene.add(pieceObject(p, material, { lines: lineMat }));

  const r = getRenderer();
  r.setSize(cw, ch, false);
  if (background) r.setClearColor(background, 1);
  else r.setClearColor('#000000', 0);
  r.render(scene, camera);

  const canvas = canvasOf(r.domElement, cw, ch);

  const fresh = new Set((highlight ?? []).map((p) => p.id ?? p));
  if (parts.some((p) => fresh.has(p.id))) {
    // The same picture again with only the visible bits of the new pieces, as a stencil.
    const stencil = new THREE.Scene();
    for (const p of parts) stencil.add(pieceObject(p, () => (fresh.has(p.id) ? maskMat : hideMat)));
    r.setClearColor('#000000', 0);
    r.render(stencil, camera);
    outline(canvas, r.domElement, Math.max(1.5, s * NEW_WIDTH));
  }
  return canvas;
}

/** A loose piece of a parts list entry, studs up, drawn at `scale` pixels per stud. */
export function renderPartIcon(item, scale) {
  const spec = PART_SPECS.get(item.shape) ?? { type: item.type, params: item.params };
  return renderParts([{ type: spec.type, params: spec.params, color: item.color, at: [0, 0, 0] }], { scale, pad: 4 });
}
