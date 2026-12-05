// Original 5-row brick alphabet. "#" = filled stud cell, "." = empty.
// Every glyph is 5 rows tall; most are 5 columns wide (I is 3, M is 7).
export const GLYPHS = {
  A: ['.###.', '#...#', '#####', '#...#', '#...#'],
  B: ['####.', '#...#', '####.', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  F: ['#####', '#....', '####.', '#....', '#....'],
  G: ['.####', '#....', '#..##', '#...#', '.###.'],
  H: ['#...#', '#...#', '#####', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..###', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '###..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  // M is 7 wide so its V can be drawn with overlapping steps: it reads as a real M and,
  // in 3D, every brick of the V rests on (or hangs from) another one.
  M: ['##...##', '###.###', '#.###.#', '#.....#', '#.....#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '####.', '#....', '#....'],
  Q: ['.###.', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '####.', '#..#.', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
  Z: ['#####', '...#.', '..#..', '.#...', '#####'],
};

export const GLYPH_ROWS = 5;
/** Width (in font cells) of the empty slot left by unsupported characters. */
export const BLANK_COLS = 5;
/** Width (in font cells) of a space between words. */
export const SPACE_COLS = 2;

// Standing letters are 7 brick layers tall: rows 1 and 3 (the vertical strokes)
// are doubled, which keeps every glyph readable without a second font.
const TALL_ROW_MAP = [0, 1, 1, 2, 3, 3, 4];

// Wide 3D letters (sizes M and L) double the outer columns: 5 → 7 columns (3 → 5 for I, 7 → 9 for M),
// which gives 2-stud-thick stems that stand up better.
const WIDE_COL_MAP = { 7: [0, 0, 1, 2, 3, 4, 5, 6, 6], 5: [0, 0, 1, 2, 3, 4, 4], 3: [0, 0, 1, 2, 2] };
export const WIDE_BLANK_COLS = 7;

export function glyphFor(char, tall = false, wide = false) {
  let g = GLYPHS[char];
  if (!g) return null;
  if (tall) g = TALL_ROW_MAP.map((r) => g[r]);
  if (wide) g = g.map((row) => WIDE_COL_MAP[row.length].map((c) => row[c]).join(''));
  return g;
}

export function isSupported(char) {
  return Boolean(GLYPHS[char]);
}

export function normalizeName(raw) {
  return String(raw ?? '')
    .toUpperCase()
    .slice(0, 20);
}
