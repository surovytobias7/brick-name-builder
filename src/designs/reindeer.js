// The reindeer ("Sob"): a small Christmas model of 33 pieces, rebuilt from photos of a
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
  P('tail', 'curvedSlope', { d: 2, high: 'right' }, 'tan', [-1, 3.2, 0]),
  P('neck', 'brick', { w: 2, d: 1 }, 'tan', [2, 3.2, 0]),
  P('neckTop', 'plate', { w: 2, d: 1 }, 'tan', [2, 4.4, 0]),
  P('chest', 'tile', { w: 2, d: 1 }, 'tan', [2, 3.2, 1]),
  // ---- Head, built facing forward on a bracket ----
  P('bracket', 'bracket', {}, 'darkblue', [2, 4.8, 0]),
  P('face', 'plate', { w: 4, d: 4 }, 'tan', [1, 4.8, 1.4], FACE),
  // Cheeks: wedge plates with their outer bottom corners cut, hanging one stud below the face.
  P('cheekL', 'wedgeCut', { cut: [0, 1] }, 'tan', [1, 3.8, 1.8], FACE),
  P('cheekR', 'wedgeCut', { cut: [1, 1] }, 'tan', [3, 3.8, 1.8], FACE),
  P('jumper', 'jumper', {}, 'tan', [2, 4.8, 2.2], FACE),
  // Muzzle: two white quarter circles, the black nose on the jumper's middle stud.
  P('muzzleL', 'quarterTile', { round: [0, 1] }, 'white', [2, 3.8, 2.2], FACE),
  P('muzzleR', 'quarterTile', { round: [1, 1] }, 'white', [3, 3.8, 2.2], FACE),
  P('nose', 'roundPlate', {}, 'black', [2.5, 4.8, 2.6], FACE),
  P('eyeL', 'eyeTile', {}, 'white', [2, 5.8, 1.8], FACE),
  P('eyeR', 'eyeTile', {}, 'white', [3, 5.8, 1.8], FACE),
  // Ears: curved slopes sticking out sideways, thick end at the head.
  P('earL', 'curvedSlope', { d: 1, high: 'right' }, 'tan', [0, 5.8, 1.8], FACE),
  P('earR', 'curvedSlope', { d: 1, high: 'left' }, 'tan', [4, 5.8, 1.8], FACE),
  // Forehead: wedge plates with the top outer corners cut.
  P('browL', 'wedgeCut', { cut: [0, 0] }, 'tan', [1, 6.8, 1.8], FACE),
  P('browR', 'wedgeCut', { cut: [1, 0] }, 'tan', [3, 6.8, 1.8], FACE),
  // Antlers: rounded corner plates curving up and out, two gold stars on each.
  P('antlerL', 'roundCorner', { missing: [1, 0] }, 'reddishbrown', [1, 7.8, 2.2], FACE),
  P('antlerR', 'roundCorner', { missing: [0, 0] }, 'reddishbrown', [3, 7.8, 2.2], FACE),
  P('starL1', 'star', {}, 'pearlgold', [1, 8.8, 2.6], FACE),
  P('starL2', 'star', {}, 'pearlgold', [2, 7.8, 2.6], FACE),
  P('starR1', 'star', {}, 'pearlgold', [4, 8.8, 2.6], FACE),
  P('starR2', 'star', {}, 'pearlgold', [3, 7.8, 2.6], FACE),
];

/**
 * Steps of the booklet. `build` 1 is the body, 2 the head (built on its own), and the
 * last step puts the head on the neck. `view` 'front' looks at the face straight on.
 */
const steps = [
  { build: 1, add: ['foot1', 'foot2', 'legBack'] },
  { build: 1, add: ['foot3', 'foot4', 'legFront1', 'legFront2'] },
  { build: 1, add: ['belly'] },
  { build: 1, add: ['back'] },
  { build: 1, add: ['tail', 'neck', 'neckTop', 'chest'] },
  { build: 2, add: ['bracket', 'face'] },
  { build: 2, add: ['cheekL', 'cheekR', 'jumper'] },
  { build: 2, add: ['muzzleL', 'muzzleR', 'nose', 'eyeL', 'eyeR'] },
  { build: 2, add: ['earL', 'earR', 'browL', 'browR'] },
  { build: 2, add: ['antlerL', 'antlerR', 'starL1', 'starL2', 'starR1', 'starR2'] },
  { build: 3, add: [] },
];

export const REINDEER = {
  id: 'sob',
  name: 'SOB',
  label: 'Sob',
  parts,
  steps,
};
