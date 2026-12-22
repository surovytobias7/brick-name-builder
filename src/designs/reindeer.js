// The reindeer ("Sob"): a small Christmas model rebuilt from photos of a
// real build. Unlike the letter designs it uses special pieces (see parts.js), and its
// head is built sideways on a bracket, so its pieces and steps are listed by hand.
//
// World axes (studs): x along the body (tail at x = 0, chest at x = 4), y up,
// z towards the viewer (the body is 2 studs deep, z 0..2). The head looks at the viewer.
// `at` is where the piece's box starts after its turn (smallest x, y, z).

/** Face pieces: studs turned from up to the front (a quarter turn about x). */
const FACE = [1, 0, 0];

const P = (id, type, params, color, at, rot) => ({ id, type, params, color, at, ...(rot ? { rot } : {}) });

const parts = [
  // ---- Legs: black round feet under nougat 1x2 bricks (front legs two bricks tall) ----
  P('foot1', 'roundPlate', {}, 'black', [0, 0, 0]),
  P('foot2', 'roundPlate', {}, 'black', [0, 0, 1]),
  P('legBack', 'brick', { w: 1, d: 2 }, 'nougat', [0, 0.4, 0]),
  P('foot3', 'roundPlate', {}, 'black', [3, 0, 0]),
  P('foot4', 'roundPlate', {}, 'black', [3, 0, 1]),
  P('legFront1', 'brick', { w: 1, d: 2 }, 'nougat', [3, 0.4, 0]),
  P('legFront2', 'brick', { w: 1, d: 2 }, 'nougat', [3, 1.6, 0]),
  // ---- Body: the belly slope on the back legs, a 2x4 plate on top, tail and neck ----
  P('belly', 'invSlope', {}, 'tan', [0, 1.6, 0]),
  P('back', 'plate', { w: 4, d: 2 }, 'tan', [0, 2.8, 0]),
  P('tail', 'curvedSlope', { d: 2, high: 'right' }, 'tan', [0, 3.2, 0]),
  P('neck', 'brick', { w: 2, d: 1 }, 'tan', [2, 3.2, 0]),
  P('neckTop', 'plate', { w: 2, d: 1 }, 'tan', [2, 4.4, 0]),
  P('chest', 'tile', { w: 2, d: 1 }, 'tan', [2, 3.2, 1]),
  // ---- Head, built facing forward on a bracket (its 2x2 face is at z = 1.2) ----
  // Pieces as in the LEGO store model "Festive Reindeer" (REINDEER-1 on Rebrickable).
  P('bracket', 'bracket', {}, 'darkblue', [2, 4.8, 0]),
  // Face: a 2x4 wedge plate on the bracket's lower studs, wide edge up, hanging one stud below it.
  P('face', 'wedgePlate', {}, 'tan', [1, 3.8, 1.2], FACE),
  // Antlers, front: rounded corner plates on the bracket's upper studs, one row sticking up
  // above the head, the third corner hidden under the forehead.
  P('antlerFrontL', 'roundCorner', { missing: [0, 1] }, 'reddishbrown', [1, 5.8, 1.2], FACE),
  P('antlerFrontR', 'roundCorner', { missing: [1, 1] }, 'reddishbrown', [3, 5.8, 1.2], FACE),
  // Forehead: two wedged bricks, smooth side to the front, top outer corners cut; each sits with
  // its raised wide end on the stud of a front antler, its tip half reaching down beside it.
  P('browL', 'wedgedBrick', { cut: [0, 0] }, 'tan', [1, 5.8, 1.2], FACE),
  P('browR', 'wedgedBrick', { cut: [1, 0] }, 'tan', [3, 5.8, 1.2], FACE),
  // Eyes on the face's upper studs, the white half-round jumper on its lower studs, the nose on the jumper.
  P('eyeL', 'eyeTile', {}, 'white', [2, 4.8, 1.6], FACE),
  P('eyeR', 'eyeTile', {}, 'white', [3, 4.8, 1.6], FACE),
  P('muzzle', 'muzzle', {}, 'white', [2, 3.8, 1.6], FACE),
  P('nose', 'roundPlate', {}, 'black', [2.5, 3.8, 2.0], FACE),
  // Ears: curved 3x1 bricks with their raised tall ends on the two studs of the bracket's base,
  // behind its face, side by side; the curves run down and out to the thin tips.
  P('earL', 'curvedBrick', { high: 'right' }, 'tan', [0, 4.8, 0]),
  P('earR', 'curvedBrick', { high: 'left' }, 'tan', [3, 4.8, 0]),
  // Antlers, back: rounded corner plates clipped from behind onto the front ones, reaching out
  // and up; a gold star on each back and each front antler.
  P('antlerBackL', 'roundCorner', { missing: [1, 0] }, 'reddishbrown', [0, 6.8, 0.8], FACE),
  P('antlerBackR', 'roundCorner', { missing: [0, 0] }, 'reddishbrown', [4, 6.8, 0.8], FACE),
  P('starL1', 'star', {}, 'pearlgold', [0, 7.8, 1.2], FACE),
  P('starR1', 'star', {}, 'pearlgold', [5, 7.8, 1.2], FACE),
  P('starL2', 'star', {}, 'pearlgold', [1, 6.8, 1.6], FACE),
  P('starR2', 'star', {}, 'pearlgold', [4, 6.8, 1.6], FACE),
];

/**
 * Steps of the booklet. `build` 1 is the body, 2 the head (built on its own), and the
 * last step puts the head on the neck. `view` 'front' looks at the face straight on.
 */
// Views: the usual three-quarter front view, unless a step needs another side to show a joint.
const REAR = [-0.9, 0.55, -0.7];
const SIDE = [-1, 0.45, 0.35];

const steps = [
  { build: 1, add: ['legBack', 'foot1', 'foot2'] },
  { build: 1, add: ['legFront1', 'legFront2', 'foot3', 'foot4'] },
  { build: 1, add: ['belly'] },
  { build: 1, add: ['back'] },
  { build: 1, add: ['tail', 'neck', 'neckTop', 'chest'] },
  // The bracket and the face, seen from behind so the bracket shows.
  { build: 2, add: ['bracket', 'face'], view: REAR },
  { build: 2, add: ['antlerFrontL', 'antlerFrontR'] },
  { build: 2, add: ['browL', 'browR'] },
  { build: 2, add: ['eyeL', 'eyeR', 'muzzle', 'nose'] },
  { build: 2, add: ['earL', 'earR'] },
  // The back antlers clip on from behind: seen from the back.
  { build: 2, add: ['antlerBackL', 'antlerBackR'], view: REAR },
  { build: 2, add: ['starL1', 'starR1', 'starL2', 'starR2'] },
  // The bracket goes on the neck: from the side, so the joint shows.
  { build: 3, add: [], view: SIDE },
];

export const REINDEER = {
  id: 'sob',
  name: 'SOB',
  label: 'Sob',
  parts,
  steps,
};
