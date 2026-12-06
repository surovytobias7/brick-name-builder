// three.js renderer for the standing-letter view. 1 world unit = 1 stud (8 mm).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { COLORS } from './layout.js';

const BRICK_H = 1.2; // 9.6 mm / 8 mm
const PLATE_H = 0.4;
const STUD_R = 0.3;
const STUD_H = 0.22;
const SEAM = 0.04; // visible gap between neighbouring bricks
const PLATE_GAP = 2; // studs between baseplates in the scene
const BASEPLATE_COLOR = '#9da2ae';

function material(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.02 });
}

export function createVolumeScene(host) {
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
  // On touch screens a vertical swipe scrolls the page; a sideways one spins the name
  // and two fingers zoom. (OrbitControls would otherwise take every touch.)
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch) renderer.domElement.style.touchAction = 'pan-y';

  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8370', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  const geo = {
    box: new THREE.BoxGeometry(1, 1, 1),
    stud: new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 16),
  };
  const mats = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, material(c)]));
  mats.baseplate = material(BASEPLATE_COLOR);

  let group = null;
  let frame = 0;
  let firstFit = true;

  const dummy = new THREE.Object3D();
  function instanced(geometry, mat, transforms) {
    const mesh = new THREE.InstancedMesh(geometry, mat, Math.max(transforms.length, 1));
    mesh.count = transforms.length;
    transforms.forEach(([x, y, z, sx, sy, sz], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function build(model) {
    const g = new THREE.Group();
    const boxes = {};
    const studs = {};
    const push = (bucket, key, v) => (bucket[key] ??= []).push(v);
    const totalW = model.plates.reduce((n, p) => n + p.w, 0) + (model.plates.length - 1) * PLATE_GAP;
    const ox = -totalW / 2;
    const oz = -model.bp.h / 2;
    let maxLayer = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    model.plates.forEach((plate, pi) => {
      const px = ox + model.plates.slice(0, pi).reduce((n, p) => n + p.w + PLATE_GAP, 0);
      // A strip of joined baseplates: one slab per baseplate with a hairline seam between them.
      const segW = plate.w / (plate.segments ?? 1);
      for (let s = 0; s < (plate.segments ?? 1); s++) {
        push(boxes, 'baseplate', [px + s * segW + segW / 2, PLATE_H / 2, oz + plate.h / 2, segW - 0.06, PLATE_H, plate.h]);
      }
      for (let x = 0; x < plate.w; x++) {
        for (let z = 0; z < plate.h; z++) push(studs, 'baseplate', [px + x + 0.5, PLATE_H + STUD_H / 2, oz + z + 0.5, 1, 1, 1]);
      }
      for (const b of plate.pieces) {
        const y0 = PLATE_H + b.z * BRICK_H;
        maxLayer = Math.max(maxLayer, b.z + 1);
        minX = Math.min(minX, px + b.x);
        minZ = Math.min(minZ, oz + b.y);
        maxZ = Math.max(maxZ, oz + b.y + b.h);
        maxX = Math.max(maxX, px + b.x + b.w);
        push(boxes, b.color, [px + b.x + b.w / 2, y0 + BRICK_H / 2, oz + b.y + b.h / 2, b.w - SEAM, BRICK_H - SEAM / 2, b.h - SEAM]);
        for (let x = 0; x < b.w; x++) {
          for (let z = 0; z < b.h; z++) push(studs, b.color, [px + b.x + x + 0.5, y0 + BRICK_H + STUD_H / 2, oz + b.y + z + 0.5, 1, 1, 1]);
        }
      }
    });

    for (const [k, list] of Object.entries(boxes)) g.add(instanced(geo.box, mats[k], list));
    for (const [k, list] of Object.entries(studs)) g.add(instanced(geo.stud, mats[k], list));
    // Frame the letters themselves; with no letters, frame the empty baseplate.
    const hasLetters = maxX > minX;
    return {
      group: g,
      width: totalW,
      depth: model.bp.h,
      height: PLATE_H + maxLayer * BRICK_H,
      lettersW: hasLetters ? maxX - minX : totalW,
      centerX: hasLetters ? (minX + maxX) / 2 : 0,
      centerZ: hasLetters ? (minZ + maxZ) / 2 : 0,
      rowsDepth: hasLetters ? maxZ - minZ : model.bp.h,
    };
  }

  function fit({ width, depth, height, lettersW, centerX, centerZ, rowsDepth }) {
    // Frame the letters (not the whole empty baseplate depth) so the name fills the view.
    // Fit the name's width to the horizontal FOV and its height to the vertical FOV.
    // Narrow (phone) views get a smaller margin so the name is not tiny.
    const halfW = Math.max(lettersW * (camera.aspect < 1.6 ? 1.1 : 1.22), 14) / 2;
    const multiRow = rowsDepth > 4;
    const halfH = Math.max(height * 2.2, multiRow ? rowsDepth * 1.3 + height : 8) / 2;
    const fovV = THREE.MathUtils.degToRad(camera.fov);
    const fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect);
    const dist = Math.max(halfW / Math.tan(fovH / 2), halfH / Math.tan(fovV / 2)) + depth * 0.25;
    const target = new THREE.Vector3(centerX, height * 0.42, centerZ);
    controls.target.copy(target);
    // Slightly above and in front, turned a little to show the depth of the letters.
    // Low, slightly-left three-quarter view, like looking at letters standing on a table.
    // With several rows, look down more steeply so the back row is not hidden.
    const dir = new THREE.Vector3(-0.22, multiRow ? 0.85 : 0.3, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, dist);
    controls.minDistance = dist * 0.3;
    controls.maxDistance = dist * 2.5;
    camera.near = dist / 50;
    camera.far = dist * 10;
    camera.updateProjectionMatrix();

    const s = Math.max(width, depth) * 0.75;
    sun.position.set(-s * 0.6, s * 1.4, s);
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 5 });
    sun.shadow.camera.updateProjectionMatrix();
  }

  let lastBuilt = null;
  let lastWidth = 0;
  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // A new width (phone turned, window resized) frames the name again.
    if (lastBuilt && w !== lastWidth) fit(lastBuilt);
    lastWidth = w;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let lastExtent = null;
  function setModel(model) {
    if (group) {
      scene.remove(group);
      group.children.forEach((m) => m.dispose?.());
    }
    const built = build(model);
    group = built.group;
    scene.add(group);
    // Refit only when the footprint changes, so typing does not reset a rotated view.
    const extent = `${built.width}x${built.depth}x${Math.round(built.height)}x${Math.round(built.lettersW / 4)}x${Math.round(built.rowsDepth)}`;
    if (firstFit || extent !== lastExtent) fit(built);
    lastBuilt = built;
    lastExtent = extent;
    firstFit = false;
  }

  function loop() {
    frame = requestAnimationFrame(loop);
    controls.update();
    renderer.render(scene, camera);
  }
  loop();

  return {
    setModel,
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      group?.children.forEach((m) => m.dispose?.());
      Object.values(geo).forEach((x) => x.dispose());
      Object.values(mats).forEach((x) => x.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
