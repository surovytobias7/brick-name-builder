// three.js view of a ready-made design: coloured (or round) plates, bricks and the
// decorations (flowers, bouquets, hearts, stalks, dial). 1 world unit = 1 stud.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ALL_COLORS, roundHasStud } from './model.js';
import { pieceObject } from './partsMesh.js';
import { partsBounds } from './partsModel.js';

const BRICK_H = 1.2;
const PLATE_H = 0.4;
const STUD_R = 0.3;
const STUD_H = 0.22;
const SEAM = 0.04;

export function createDesignScene(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'lego-volume-canvas';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.5, 2000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.49;
  if (window.matchMedia('(pointer: coarse)').matches) renderer.domElement.style.touchAction = 'pan-y';

  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8370', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  const geo = {
    box: new THREE.BoxGeometry(1, 1, 1),
    stud: new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 20),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 32),
    sphere: new THREE.SphereGeometry(1, 16, 12),
    heart: heartGeometry(),
  };
  const mats = new Map();
  const mat = (color) => {
    const hex = ALL_COLORS[color] ?? color;
    if (!mats.has(hex)) mats.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42, metalness: 0.02 }));
    return mats.get(hex);
  };

  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.22 });
  let group = null;
  let frame = 0;
  let framing = null;
  let tween = null;

  const dummy = new THREE.Object3D();
  function instanced(geometry, material, transforms) {
    const mesh = new THREE.InstancedMesh(geometry, material, Math.max(transforms.length, 1));
    mesh.count = transforms.length;
    transforms.forEach(([x, y, z, sx, sy, sz], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  /** A single mesh (decorations), added to `parent`. */
  function part(parent, geometry, color, { pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0] } = {}) {
    const m = new THREE.Mesh(geometry, mat(color));
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /** A 1x1 round plate with a flower edge, its stud on top (centre at the origin, standing on y = 0). */
  function smallFlower(parent, color, pos, tilt = [0, 0, 0]) {
    const f = new THREE.Group();
    f.position.set(...pos);
    f.rotation.set(...tilt);
    part(f, geo.cyl, color, { pos: [0, 0.2, 0], scale: [0.34, 0.4, 0.34] });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      part(f, geo.sphere, color, { pos: [Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], scale: [0.2, 0.19, 0.2] });
    }
    part(f, geo.cyl, color, { pos: [0, 0.48, 0], scale: [0.24, 0.18, 0.24] });
    part(f, geo.cyl, 'stemgreen', { pos: [0, 0.52, 0], scale: [0.11, 0.14, 0.11] });
    parent.add(f);
    return f;
  }

  function decoration(d, cx, y0, cz) {
    const g = new THREE.Group();
    g.position.set(cx, y0, cz);
    if (d.shape === 'heart') {
      part(g, geo.heart, d.color, { pos: [0, 0, 0], rot: [-Math.PI / 2, 0, 0], scale: [1.25, 1.25, 1] });
    } else if (d.shape === 'flower') {
      smallFlower(g, d.color, [0, 0, 0]);
    } else if (d.shape === 'sunflower') {
      // 2x2 leaves under a 2x2 flower with an open stud.
      for (const a of [0.5, 2.6, 4.6]) {
        part(g, geo.sphere, 'leafgreen', { pos: [Math.cos(a) * 0.55, 0.14, Math.sin(a) * 0.55], scale: [0.62, 0.1, 0.34], rot: [0, -a, 0] });
      }
      const petals = 12;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        part(g, geo.sphere, d.color, { pos: [Math.cos(a) * 0.52, 0.36, Math.sin(a) * 0.52], scale: [0.3, 0.12, 0.17], rot: [0, -a, 0.18] });
      }
      part(g, geo.cyl, d.color, { pos: [0, 0.4, 0], scale: [0.48, 0.22, 0.48] });
      part(g, geo.cyl, '#f0a91a', { pos: [0, 0.6, 0], scale: [0.3, 0.2, 0.3] });
      part(g, geo.cyl, '#7a5a12', { pos: [0, 0.66, 0], scale: [0.16, 0.12, 0.16] });
    } else if (d.shape === 'bouquet') {
      // A dark green stem piece with six flowers on bent stalks.
      part(g, geo.cyl, 'stemgreen', { pos: [0, 0.2, 0], scale: [0.3, 0.4, 0.3] });
      const spots = [
        [0.0, 1.55, -0.15], [0.62, 1.3, -0.4], [-0.62, 1.3, -0.4],
        [0.75, 0.95, 0.45], [-0.75, 0.95, 0.45], [0.05, 1.05, 0.7],
      ];
      for (const [x, y, z] of spots) {
        const len = Math.hypot(x, y - 0.4, z);
        const stem = part(g, geo.cyl, 'stemgreen', { pos: [x / 2, (y + 0.4) / 2, z / 2], scale: [0.06, len, 0.06] });
        stem.lookAt(new THREE.Vector3(x, y, z).add(g.position));
        stem.rotateX(Math.PI / 2);
        smallFlower(g, d.color, [x, y - 0.1, z], [z * 0.6, 0, -x * 0.6]);
      }
    } else if (d.shape === 'stalk') {
      // A lime plant stalk on a 1x1 round plate, curling over at the top.
      const s = d.dir ?? 1;
      part(g, geo.cyl, d.color, { pos: [0, 0.2, 0], scale: [0.36, 0.4, 0.36] });
      part(g, geo.cyl, d.color, { pos: [0, 1.15, 0], scale: [0.15, 1.6, 0.15] });
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 10, 24, Math.PI * 1.25), mat(d.color));
      curl.position.set(s * 0.34, 1.95, 0);
      curl.rotation.set(0, s > 0 ? 0 : Math.PI, 0);
      curl.castShadow = true;
      g.add(curl);
    } else if (d.shape === 'dial') {
      // A round 2x2 tile with a small dial (black rim, light face, red hand) on a short black post.
      part(g, geo.cyl, d.color, { pos: [0, 0.16, 0], scale: [0.98, 0.32, 0.98] });
      part(g, geo.cyl, 'black', { pos: [0, 0.5, 0], scale: [0.09, 0.4, 0.09] });
      const dial = new THREE.Group();
      dial.position.set(0, 0.85, 0.05);
      dial.rotation.set(Math.PI / 2 - 0.5, 0, 0);
      part(dial, geo.cyl, 'black', { scale: [0.45, 0.34, 0.45] });
      part(dial, geo.cyl, 'silver', { pos: [0, 0.175, 0], scale: [0.36, 0.02, 0.36] });
      part(dial, geo.box, 'red', { pos: [0.08, 0.19, -0.05], scale: [0.22, 0.02, 0.04], rot: [0, 0.6, 0] });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        part(dial, geo.box, 'black', { pos: [Math.cos(a) * 0.29, 0.19, Math.sin(a) * 0.29], scale: [0.08, 0.02, 0.03], rot: [0, -a, 0] });
      }
      g.add(dial);
    }
    return g;
  }

  /** A model of special pieces (the reindeer): every piece on its own, standing on a shadow catcher. */
  function buildParts(model) {
    const g = new THREE.Group();
    const { min, max } = partsBounds(model.parts);
    const inner = new THREE.Group();
    inner.position.set(-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2);
    for (const p of model.parts) inner.add(pieceObject(p, mat, { shadows: true }));
    g.add(inner);
    const span = Math.max(max[0] - min[0], max[2] - min[2]) * 3 + 8;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(span, span), shadowMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    g.add(ground);
    return { group: g, width: max[0] - min[0], depth: max[2] - min[2], height: max[1] - min[1] };
  }

  function build(model) {
    if (model.kind === 'parts') return buildParts(model);
    const g = new THREE.Group();
    const boxes = {};
    const studs = {};
    const push = (bucket, key, v) => (bucket[key] ??= []).push(v);
    const ox = -model.bp.w / 2;
    const oz = -model.bp.h / 2;

    for (const b of model.bases) {
      if (b.shape === 'round') {
        part(g, geo.cyl, b.color, { pos: [ox + b.x + b.w / 2, PLATE_H / 2, oz + b.y + b.h / 2], scale: [b.w / 2, PLATE_H, b.h / 2] });
      } else {
        push(boxes, b.color, [ox + b.x + b.w / 2, PLATE_H / 2, oz + b.y + b.h / 2, b.w - 0.06, PLATE_H, b.h - 0.06]);
      }
      for (let x = 0; x < b.w; x++) {
        for (let y = 0; y < b.h; y++) {
          if (b.shape === 'round' && !roundHasStud(x, y, b.w)) continue;
          push(studs, b.color, [ox + b.x + x + 0.5, PLATE_H + STUD_H / 2, oz + b.y + y + 0.5, 1, 1, 1]);
        }
      }
    }
    const pieces = model.plates[0].pieces;
    let top = PLATE_H;
    for (const p of pieces) {
      if (p.kind === 'deco') {
        const y0 = PLATE_H + p.z * BRICK_H;
        g.add(decoration(p, ox + p.x + p.w / 2, y0, oz + p.y + p.h / 2));
        continue;
      }
      const y0 = PLATE_H + p.z * BRICK_H;
      top = Math.max(top, y0 + BRICK_H);
      push(boxes, p.color, [ox + p.x + p.w / 2, y0 + BRICK_H / 2, oz + p.y + p.h / 2, p.w - SEAM, BRICK_H - SEAM / 2, p.h - SEAM]);
      for (let x = 0; x < p.w; x++) {
        for (let y = 0; y < p.h; y++) push(studs, p.color, [ox + p.x + x + 0.5, y0 + BRICK_H + STUD_H / 2, oz + p.y + y + 0.5, 1, 1, 1]);
      }
    }
    for (const [k, list] of Object.entries(boxes)) g.add(instanced(geo.box, mat(k), list));
    for (const [k, list] of Object.entries(studs)) g.add(instanced(geo.stud, mat(k), list));
    return { group: g, width: model.bp.w, depth: model.bp.h, height: top };
  }

  /** Camera direction for a side: a low three-quarter view from the front or the back. */
  const sideDir = (side) => new THREE.Vector3(side === 'back' ? 0.22 : -0.22, 0.42, side === 'back' ? -1 : 1).normalize();

  function frameFor({ width, depth, height }, side) {
    const halfW = Math.max(width * (camera.aspect < 1.6 ? 1.05 : 1.12), 8) / 2;
    const halfH = Math.max(height * 1.45, depth * 0.8, 6) / 2;
    const fovV = THREE.MathUtils.degToRad(camera.fov);
    const fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect);
    const dist = Math.max(halfW / Math.tan(fovH / 2), halfH / Math.tan(fovV / 2)) + depth * 0.5;
    const target = new THREE.Vector3(0, height * 0.4, 0);
    return { target, position: target.clone().addScaledVector(sideDir(side), dist), dist };
  }

  function fit(built, side, animate) {
    const f = frameFor(built, side);
    controls.target.copy(f.target);
    controls.minDistance = f.dist * 0.35;
    controls.maxDistance = f.dist * 2.5;
    camera.near = f.dist / 50;
    camera.far = f.dist * 10;
    camera.updateProjectionMatrix();
    if (animate) {
      // Swing around the model (keeping the distance) instead of cutting.
      const from = camera.position.clone().sub(f.target);
      const to = f.position.clone().sub(f.target);
      tween = { from, to, start: performance.now(), target: f.target };
    } else {
      tween = null;
      camera.position.copy(f.position);
    }
    const s = Math.max(built.width, built.depth) * 0.8;
    sun.position.set(-s * 0.6, s * 1.4, s * (side === 'back' ? -1 : 1));
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 5 });
    sun.shadow.camera.updateProjectionMatrix();
  }

  let built = null;
  let side = 'front';
  let lastWidth = 0;
  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (built && w !== lastWidth) fit(built, side, false);
    lastWidth = w;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  function dispose(g) {
    g?.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !o.geometry.userData.shared && !Object.values(geo).includes(o.geometry)) o.geometry.dispose();
    });
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (tween) {
      const t = Math.min(1, (now - tween.start) / 650);
      const e = 1 - (1 - t) ** 3;
      // Spherical interpolation of the camera offset, so it circles the model.
      const a = new THREE.Spherical().setFromVector3(tween.from);
      const b = new THREE.Spherical().setFromVector3(tween.to);
      let dTheta = b.theta - a.theta;
      if (dTheta > Math.PI) dTheta -= Math.PI * 2;
      if (dTheta < -Math.PI) dTheta += Math.PI * 2;
      const s = new THREE.Spherical(a.radius + (b.radius - a.radius) * e, a.phi + (b.phi - a.phi) * e, a.theta + dTheta * e);
      camera.position.copy(tween.target).add(new THREE.Vector3().setFromSpherical(s));
      if (t >= 1) tween = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(loop);

  return {
    setModel(model) {
      if (group) {
        scene.remove(group);
        dispose(group);
      }
      built = build(model);
      group = built.group;
      scene.add(group);
      fit(built, side, false);
    },
    /** Turn to the front or the back of the model. */
    setSide(next) {
      side = next;
      if (built) fit(built, side, true);
    },
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      dispose(group);
      Object.values(geo).forEach((x) => x.dispose());
      mats.forEach((m) => m.dispose());
      shadowMat.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/** Flat heart, about one stud wide, extruded to tile height (built in the x/y plane). */
function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.15, -0.28, -0.5, -0.08, -0.5, 0.14);
  s.bezierCurveTo(-0.5, 0.36, -0.3, 0.46, -0.18, 0.44);
  s.bezierCurveTo(-0.06, 0.43, 0, 0.34, 0, 0.26);
  s.bezierCurveTo(0, 0.34, 0.06, 0.43, 0.18, 0.44);
  s.bezierCurveTo(0.3, 0.46, 0.5, 0.36, 0.5, 0.14);
  s.bezierCurveTo(0.5, -0.08, 0.15, -0.28, 0, -0.42);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  return g;
}
