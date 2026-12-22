// The reindeer ("Sob"): the LEGO store model "Festive Reindeer" (REINDEER-1 on Rebrickable),
// 33 pieces, rebuilt from its official picture and photos of the real pieces. Unlike the letter
// designs it uses special pieces (see parts.js), and its face is built sideways on a bracket, so
// its pieces and steps are listed by hand.
//
// World axes (studs): x along the body (the tail's tip at x = -1, the chest at x = 3), y up,
// z towards the viewer (the body is 2 studs deep, z 0..2). The head looks at the viewer.
// `at` is where the piece's box starts after its turn (smallest x, y, z).

/** Face pieces: studs turned from up to the front (a quarter turn about x). */
const FACE = [1, 0, 0];
/** The same, but upside down on the face (first a half turn about y). */
const FACE_DOWN = [1, 2, 0];
/** Pieces lying front to back: their right end (x) turned to the back (a quarter turn about y). */
const BACK = [0, 1, 0];

const P = (id, type, params, color, at, rot) => ({ id, type, params, color, at, ...(rot ? { rot } : {}) });

const parts = [
  // ---- Legs: black round feet under nougat log bricks (front legs two bricks tall) ----
  P('foot1', 'roundPlate', {}, 'black', [0, 0, 0]),
  P('foot2', 'roundPlate', {}, 'black', [0, 0, 1]),
  P('legBack', 'palisade', { w: 1, d: 2 }, 'nougat', [0, 0.4, 0]),
  P('foot3', 'roundPlate', {}, 'black', [2, 0, 0]),
  P('foot4', 'roundPlate', {}, 'black', [2, 0, 1]),
  P('legFront1', 'palisade', { w: 1, d: 2 }, 'nougat', [2, 0.4, 0]),
  P('legFront2', 'palisade', { w: 1, d: 2 }, 'nougat', [2, 1.6, 0]),
  // ---- Body: the belly slopes on the back legs, a 2x3 plate on top, tail and neck ----
  P('bellyBack', 'invSlope', { d: 1 }, 'tan', [0, 1.6, 0]),
  P('bellyFront', 'invSlope', { d: 1 }, 'tan', [0, 1.6, 1]),
  P('back', 'plate', { w: 3, d: 2 }, 'tan', [0, 2.8, 0]),
  // Tail: a left and a right wedged slope side by side, their raised wide halves on the plate's
  // last studs, their tips reaching down behind the plate's end.
  P('tailBack', 'wedgedBrick', { cut: [0, 0] }, 'tan', [-1, 2.8, 0]),
  P('tailFront', 'wedgedBrick', { cut: [0, 1] }, 'tan', [-1, 2.8, 1]),
  P('neck', 'brick', { w: 2, d: 2 }, 'tan', [1, 3.2, 0]),
  // ---- Head, facing forward on a bracket (its 2x2 face is at z = 2.2) ----
  // The bracket's base is on the front studs of the neck.
  P('bracket', 'bracket', {}, 'darkblue', [1, 4.4, 1]),
  // Back of the head: two curved bricks, their stud ends on the bracket's base, their tall
  // rounded ends reaching down to the back studs of the neck.
  P('napeL', 'curvedTop', { high: 'right' }, 'darktan', [1, 4.4, 0], BACK),
  P('napeR', 'curvedTop', { high: 'right' }, 'darktan', [2, 4.4, 0], BACK),
  // Ears: curved 3x1 bricks with their raised tall ends on the studs of the dark tan ones,
  // side by side behind the bracket's upright; the curves run down and out to the thin tips.
  P('earL', 'curvedBrick', { high: 'right' }, 'tan', [-1, 4.8, 1]),
  P('earR', 'curvedBrick', { high: 'left' }, 'tan', [2, 4.8, 1]),
  // Face: a 2x4 wedge plate on the bracket's lower studs, wide edge up, hanging one stud below it.
  P('face', 'wedgePlate', {}, 'tan', [0, 3.4, 2.2], FACE),
  // Antlers, front: rounded corner plates on the bracket's upper studs, one row sticking up
  // above the head, the third corner hidden under the forehead.
  P('antlerFrontL', 'roundCorner', { missing: [0, 1] }, 'reddishbrown', [0, 5.4, 2.2], FACE),
  P('antlerFrontR', 'roundCorner', { missing: [1, 1] }, 'reddishbrown', [2, 5.4, 2.2], FACE),
  // Forehead: two wedged slopes, smooth side to the front, top outer corners cut; each sits with
  // its raised wide end on the stud of a front antler, its tip half reaching down beside it.
  P('browL', 'wedgedBrick', { cut: [0, 0] }, 'tan', [0, 5.4, 2.2], FACE),
  P('browR', 'wedgedBrick', { cut: [1, 0] }, 'tan', [2, 5.4, 2.2], FACE),
  // Eyes on the face's upper studs, the white half-round jumper (straight edge down) on its
  // lower studs, the nose on the jumper.
  P('eyeL', 'eyeTile', {}, 'white', [1, 4.4, 2.6], FACE),
  P('eyeR', 'eyeTile', {}, 'white', [2, 4.4, 2.6], FACE),
  P('muzzle', 'muzzle', {}, 'white', [1, 3.4, 2.6], FACE_DOWN),
  P('nose', 'roundPlate', {}, 'black', [1.5, 3.4, 3.0], FACE),
  // Antlers, back: rounded corner plates clipped from behind onto the front ones, reaching out
  // and up; a gold star on each back and each front antler.
  P('antlerBackL', 'roundCorner', { missing: [1, 0] }, 'reddishbrown', [-1, 6.4, 1.8], FACE),
  P('antlerBackR', 'roundCorner', { missing: [0, 0] }, 'reddishbrown', [3, 6.4, 1.8], FACE),
  P('starL1', 'star', {}, 'pearlgold', [-1, 7.4, 2.2], FACE),
  P('starR1', 'star', {}, 'pearlgold', [4, 7.4, 2.2], FACE),
  P('starL2', 'star', {}, 'pearlgold', [0, 6.4, 2.6], FACE),
  P('starR2', 'star', {}, 'pearlgold', [3, 6.4, 2.6], FACE),
];

// Views: the usual three-quarter front view, unless a step needs another side to show a joint.
const REAR = [-0.9, 0.75, -0.8];
const SIDE = [-1, 0.6, 0.55];

/**
 * Steps of the booklet: one build from the feet to the stars. Pictures of a `stage` share one
 * scale (1 the body, 2 the head on it, 3 with its antlers). `view`: where a step is seen from.
 */
const steps = [
  { stage: 1, add: ['foot1', 'foot2', 'legBack'] },
  { stage: 1, add: ['foot3', 'foot4', 'legFront1', 'legFront2'] },
  { stage: 1, add: ['bellyBack', 'bellyFront'] },
  { stage: 1, add: ['back'] },
  { stage: 1, add: ['tailBack', 'tailFront'], view: SIDE },
  { stage: 1, add: ['neck'] },
  // The bracket and what goes on its base, seen from behind: from the front its upright hides them.
  { stage: 2, add: ['bracket'], view: REAR },
  { stage: 2, add: ['napeL', 'napeR'], view: REAR },
  { stage: 2, add: ['earL', 'earR'], view: REAR },
  { stage: 2, add: ['face'] },
  { stage: 3, add: ['antlerFrontL', 'antlerFrontR'] },
  { stage: 3, add: ['browL', 'browR'] },
  { stage: 3, add: ['eyeL', 'eyeR', 'muzzle', 'nose'] },
  // The back antlers clip on from behind: seen from the back.
  { stage: 3, add: ['antlerBackL', 'antlerBackR'], view: REAR },
  { stage: 3, add: ['starL1', 'starR1', 'starL2', 'starR2'] },
];

export const REINDEER = {
  id: 'sob',
  name: 'SOB',
  label: 'Sob',
  parts,
  steps,
};
