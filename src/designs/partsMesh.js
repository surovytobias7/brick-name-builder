// three.js meshes for the special pieces of parts.js, shared by the live 3D view and
// the instruction renders. 1 world unit = 1 stud, y up.
import * as THREE from 'three';
import { placement, STUD_R, STUD_H } from './parts.js';

// Geometries are cached by shape; they are small and reused by every view and render.
const geoCache = new Map();
const edgeCache = new Map();

function solidGeometry(s) {
  const key = JSON.stringify(s);
  if (geoCache.has(key)) return geoCache.get(key);
  let g;
  if (s.t === 'box') {
    const size = s.max.map((v, i) => v - s.min[i]);
    g = new THREE.BoxGeometry(...size);
    g.translate(...s.min.map((v, i) => v + size[i] / 2));
  } else if (s.t === 'cyl') {
    g = new THREE.CylinderGeometry(s.r, s.r, s.h, 32);
    g.translate(s.c[0], s.c[1] + s.h / 2, s.c[2]);
  } else {
    const shape = new THREE.Shape(s.pts.map(([a, b]) => new THREE.Vector2(a, b)));
    g = new THREE.ExtrudeGeometry(shape, { depth: s.to - s.from, bevelEnabled: false, curveSegments: 1 });
    // The shape is drawn in x/y and extruded along +z; turn it onto the solid's axis.
    if (s.axis === 'z') g.translate(0, 0, s.from);
    else if (s.axis === 'y') {
      g.rotateX(Math.PI / 2); // (a, b, e) → (a, -e, b)
      g.translate(0, s.to, 0);
    } else {
      g.rotateY(-Math.PI / 2); // (a, b, e) → (-e, b, a)
      g.translate(s.to, 0, 0);
    }
  }
  g.userData.shared = true; // kept for every view and render: a view must not dispose it
  geoCache.set(key, g);
  return g;
}

const studGeo = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 20).translate(0, STUD_H / 2, 0);
studGeo.userData.shared = true;

function edgesOf(geometry) {
  if (!edgeCache.has(geometry)) {
    const edges = new THREE.EdgesGeometry(geometry, 28);
    edges.userData.shared = true;
    edgeCache.set(geometry, edges);
  }
  return edgeCache.get(geometry);
}

/**
 * One placed piece as a group. `material(color)` gives the surface material; with
 * `lines` (a LineBasicMaterial) the piece also gets dark outlines, like a printed manual.
 */
export function pieceObject(piece, material, { lines = null, shadows = false } = {}) {
  const { shape, rot, offset } = placement(piece);
  const g = new THREE.Group();
  const add = (geometry, color, matrix = null) => {
    const mesh = new THREE.Mesh(geometry, material(color));
    if (matrix) mesh.applyMatrix4(matrix);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    g.add(mesh);
    if (lines) {
      const l = new THREE.LineSegments(edgesOf(geometry), lines);
      if (matrix) l.applyMatrix4(matrix);
      g.add(l);
    }
  };
  for (const s of shape.solids) add(solidGeometry(s), s.color ?? piece.color);
  for (const st of shape.studs) {
    const m = new THREE.Matrix4();
    if (st.dir === 'z') m.makeRotationX(Math.PI / 2); // stud pointing +z
    m.setPosition(...st.c);
    add(studGeo, piece.color, m);
  }
  g.rotation.set(...rot.map((q) => (q * Math.PI) / 2), 'XYZ');
  g.position.set(...offset);
  return g;
}

