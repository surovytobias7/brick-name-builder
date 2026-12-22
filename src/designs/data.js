// Ready-made designs, rebuilt brick by brick from photos of real models (front and back).
//
// Units are studs and brick layers, as in the layout engine:
//   x  left → right (seen from the front)
//   y  back → front (y = 0 is the back row of the base)
//   z  brick layer (0 = standing on the base)
// A brick { x, y, z, w, h } covers studs x..x+w-1 and rows y..y+h-1 (h = depth).
// Decorations sit on the stud (x, y); z is the layer they stand on (0 = the base).

/** Colours of the designs that the generator palette does not have (hex, classic brick shades). */
export const DESIGN_COLORS = {
  coral: '#ff6d77',
  // Medium azure as it looks on real bricks (brighter than the generator's azure).
  mediumazure: '#3fb9e0',
  lavender: '#b9a4dc',
  nougat: '#b8865a',
  reddishbrown: '#82422a',
  darktan: '#958a73',
  darkpink: '#e0609a',
  mediumlavender: '#ac78ba',
  leafgreen: '#4b9f4a',
  stemgreen: '#184632',
  silver: '#c9cdd1',
  pearlgold: '#c9a13b',
};

/** Real part numbers (standard design IDs) of the bases. */
export const BASE_PARTS = { '6x8': '3036', '4x6': '3032', round8: '74611' };

const brick = (x, z, w, color, y, h = 2) => ({ x, y, z, w, h, color });

/** Two-stud-deep bricks of one letter row: [x, z, w, color] lists at depth y. */
function row(y, list) {
  return list.map(([x, z, w, color]) => brick(x, z, w, color, y));
}

/** The bricks `match` picks are really two one-stud-deep bricks, one behind the other. */
function splitDepth(bricks, match) {
  return bricks.flatMap((b) => (match(b) ? [{ ...b, h: 1 }, { ...b, y: b.y + 1, h: 1 }] : [b]));
}

/** Rectangular plates side by side, `w` studs wide and `h` deep. */
function plates(count, w, h, color) {
  return Array.from({ length: count }, (_, i) => ({ shape: 'rect', x: i * w, y: 0, w, h, color, part: BASE_PARTS[`${Math.min(w, h)}x${Math.max(w, h)}`] ?? '' }));
}

const ROUND = [{ shape: 'round', x: 0, y: 0, w: 8, h: 8, color: 'lightgrey', part: BASE_PARTS.round8 }];

/* ------------------------------------------------------------------ LEA */
// Three black 6x8 plates. Coral / lavender / pink stripes, black bars on E and A.
// The one-stud-wide pink pieces are pairs of 1x1 bricks (front and back).
const LEA_Y = 2;
const lea = {
  id: 'lea',
  name: 'LEA',
  bases: plates(3, 8, 6, 'black'),
  bricks: splitDepth([
    // L: a 2x2 stack with a foot of two pink 2x2 bricks reaching onto the middle plate; one free stud column before the E.
    ...row(LEA_Y, [
      [3, 0, 2, 'pink'], [5, 0, 2, 'pink'], [7, 0, 2, 'pink'],
      [3, 1, 2, 'lavender'], [3, 2, 2, 'coral'], [3, 3, 2, 'lavender'], [3, 4, 2, 'coral'], [3, 5, 2, 'lavender'], [3, 6, 2, 'coral'],
    ]),
    // E: black 2x4 at the bottom and top, the middle arm two 1x1 + a 2x2 in pink.
    ...row(LEA_Y, [
      [10, 0, 4, 'black'], [10, 1, 2, 'lavender'], [10, 2, 2, 'coral'],
      [10, 3, 1, 'pink'], [11, 3, 2, 'pink'],
      [10, 4, 2, 'coral'], [10, 5, 2, 'lavender'], [10, 6, 4, 'black'],
    ]),
    // A: two legs, a pink crossbar (two 1x1 + 2x2 + 2x2 + two 1x1), a black 2x4 and a pink 2x2 on top.
    ...row(LEA_Y, [
      [15, 0, 2, 'lavender'], [19, 0, 2, 'lavender'],
      [15, 1, 2, 'coral'], [19, 1, 2, 'coral'],
      [15, 2, 1, 'pink'], [16, 2, 2, 'pink'], [18, 2, 2, 'pink'], [20, 2, 1, 'pink'],
      [15, 3, 2, 'lavender'], [19, 3, 2, 'lavender'],
      [15, 4, 2, 'coral'], [19, 4, 2, 'coral'],
      [16, 5, 4, 'black'], [17, 6, 2, 'pink'],
    ]),
  ], (b) => b.color === 'pink' && b.w === 1),
  decorations: [
    { type: 'bouquet', x: 1, y: 3, z: 0, color: 'mediumlavender' },
    { type: 'bouquet', x: 22, y: 3, z: 0, color: 'mediumlavender' },
    { type: 'heart', x: 9, y: 5, z: 0, color: 'darkpink' },
  ],
};

/* -------------------------------------------------------------------- I */
// Round 8x8 plate. Tan 2x6 bars, a coral / pink stem, four yellow flowers.
const iDesign = {
  id: 'i',
  name: 'I',
  bases: ROUND,
  bricks: row(3, [
    [1, 0, 6, 'tan'],
    [3, 1, 2, 'pink'], [3, 2, 2, 'coral'], [3, 3, 2, 'pink'], [3, 4, 2, 'coral'], [3, 5, 2, 'pink'],
    [1, 6, 6, 'tan'],
  ]),
  decorations: [
    { type: 'sunflower', x: 5, y: 3, z: 7, color: 'yellow' }, // on the top bar, back row
    { type: 'sunflower', x: 1, y: 2, z: 0, color: 'yellow' }, // behind the bar, left
    { type: 'sunflower', x: 6, y: 1, z: 0, color: 'yellow' }, // behind the bar, right
    { type: 'sunflower', x: 4, y: 6, z: 0, color: 'yellow' }, // in front
    { type: 'heart', x: 1, y: 6, z: 0, color: 'pink' },
  ],
};

/* -------------------------------------------------------------------- P */
// The three P's share one shape on a round 8x8 plate: a 2x6 bar on top and in the
// middle, the bowl's right side (two 2x2 bricks) sticking out one stud past the bars.
function pBricks([top, upper, lower], [stemLow, stemMid, stemHigh] = [top, lower, upper]) {
  return row(3, [
    [1, 0, 2, stemLow], [1, 1, 2, stemMid], [1, 2, 2, stemHigh],
    [1, 3, 6, top],
    [1, 4, 2, lower], [6, 4, 2, lower],
    [1, 5, 2, upper], [6, 5, 2, upper],
    [1, 6, 6, top],
  ]);
}

const pBlue = {
  id: 'p-blue',
  name: 'P',
  variant: 'blue',
  bases: ROUND,
  bricks: pBricks(['mediumazure', 'pink', 'lavender']),
  decorations: [
    { type: 'bouquet', x: 5, y: 6, z: 0, color: 'mediumlavender' },
    { type: 'heart', x: 1, y: 6, z: 0, color: 'pink' },
  ],
};

const pNougat = {
  id: 'p-nougat',
  name: 'P',
  variant: 'nougat',
  bases: ROUND,
  bricks: pBricks(['mediumazure', 'nougat', 'lime']),
  decorations: [
    { type: 'stalk', x: 5, y: 6, z: 0, color: 'lime', dir: 1 },
    { type: 'stalk', x: 4, y: 2, z: 0, color: 'lime', dir: -1 },
    { type: 'heart', x: 1, y: 6, z: 0, color: 'darkpink' },
  ],
};

const pTan = {
  id: 'p-tan',
  name: 'P',
  variant: 'tan',
  bases: ROUND,
  bricks: pBricks(['tan', 'lime', 'mediumazure']),
  decorations: [
    { type: 'bouquet', x: 4, y: 6, z: 0, color: 'red' },
    { type: 'heart', x: 1, y: 6, z: 0, color: 'pink' },
  ],
};

/* -------------------------------------------------------------------- M */
// Two light grey 4x6 plates. Lime / azure legs, blue 2x4 shoulders, and a reddish brown V
// of 1x3 bricks in pairs (front and back).
const mDesign = {
  id: 'm',
  name: 'M',
  bases: plates(2, 6, 4, 'lightgrey'),
  bricks: splitDepth(row(1, [
    [2, 0, 2, 'lime'], [9, 0, 2, 'lime'],
    [2, 1, 2, 'mediumazure'], [9, 1, 2, 'mediumazure'],
    [2, 2, 2, 'lime'], [9, 2, 2, 'lime'],
    [2, 3, 2, 'mediumazure'], [9, 3, 2, 'mediumazure'], [5, 3, 3, 'reddishbrown'],
    [2, 4, 4, 'blue'], [7, 4, 4, 'blue'],
    [2, 5, 3, 'reddishbrown'], [8, 5, 3, 'reddishbrown'],
    [2, 6, 2, 'lime'], [9, 6, 2, 'lime'],
  ]), (b) => b.color === 'reddishbrown'),
  decorations: [
    { type: 'dial', x: 5, y: 2, z: 0, color: 'mediumazure' }, // round 2x2 tile on studs x5..6, y2..3 (over the plate seam)
    { type: 'heart', x: 0, y: 3, z: 0, color: 'pink' },
  ],
};

/* ---------------------------------------------------------------- ARTUR */
// Six blue 6x8 plates. Every layer has its own colour, from tan at the bottom to orange on top.
// The short orange pieces are pairs of 1x2 bricks (front and back); the long bars are 2x6.
const L = ['tan', 'lime', 'mediumazure', 'coral', 'lavender', 'pink', 'orange'];
const AY = 3;
/** One letter from [relX, z, w] bricks, coloured by layer. */
const letter = (x0, list) => list.map(([x, z, w]) => brick(x0 + x, z, w, L[z], AY));
/** The R: top bar, stem, bowl sticking out one stud, and a stepped leg; `foot` is the bottom brick's x. */
const rLetter = (x0, foot) =>
  letter(x0, [
    [0, 0, 2], [foot, 0, 2],
    [0, 1, 2], [4, 1, 2],
    [0, 2, 2], [3, 2, 2],
    [0, 3, 2], [2, 3, 2], [4, 3, 2],
    [0, 4, 2], [5, 4, 2],
    [0, 5, 2], [5, 5, 2],
    [0, 6, 6],
  ]);

const artur = {
  id: 'artur',
  name: 'ARTUR',
  bases: plates(6, 6, 8, 'blue'),
  bricks: splitDepth([
    // A: legs, a 2x6 crossbar, two 2x2 at the shoulders and two 1x2 on top, centred over their joint.
    // One free stud column on its left, one between it and the R.
    ...letter(1, [
      [0, 0, 2], [4, 0, 2],
      [0, 1, 2], [4, 1, 2],
      [0, 2, 6],
      [0, 3, 2], [4, 3, 2],
      [0, 4, 2], [4, 4, 2],
      [1, 5, 2], [3, 5, 2],
      [2, 6, 2],
    ]),
    ...rLetter(8, 4),
    // T: a 2x6 bar on a 2x2 stem.
    ...letter(15, [[2, 0, 2], [2, 1, 2], [2, 2, 2], [2, 3, 2], [2, 4, 2], [2, 5, 2], [0, 6, 6]]),
    // U: two columns, each topped by two 1x2, standing on two tan 2x2 bricks that make the round bottom.
    ...letter(22, [
      [1, 0, 2], [3, 0, 2],
      ...[1, 2, 3, 4, 5, 6].flatMap((z) => [[0, z, 2], [4, z, 2]]),
    ]),
    ...rLetter(29, 5),
  ], (b) => b.color === 'orange' && b.w === 2),
  decorations: [
    // Front
    { type: 'sunflower', x: 0, y: 7, z: 0, color: 'yellow' },
    { type: 'stalk', x: 4, y: 6, z: 0, color: 'lime', dir: -1 },
    { type: 'bouquet', x: 8, y: 6, z: 0, color: 'red' },
    { type: 'heart', x: 14, y: 7, z: 0, color: 'darkpink' },
    { type: 'sunflower', x: 21, y: 6, z: 0, color: 'yellow' },
    { type: 'bouquet', x: 28, y: 6, z: 0, color: 'mediumlavender' },
    { type: 'flower', x: 33, y: 6, z: 0, color: 'mediumlavender' },
    { type: 'flower', x: 34, y: 5, z: 0, color: 'pink' },
    { type: 'flower', x: 35, y: 6, z: 0, color: 'red' },
    // Back
    { type: 'sunflower', x: 7, y: 1, z: 0, color: 'yellow' },
    { type: 'bouquet', x: 17, y: 1, z: 0, color: 'mediumlavender' },
    { type: 'stalk', x: 21, y: 2, z: 0, color: 'lime', dir: 1 },
    { type: 'sunflower', x: 31, y: 1, z: 0, color: 'yellow' },
  ],
};

export const DESIGNS = [lea, iDesign, pBlue, pNougat, pTan, mDesign, artur];
