// Original 5-row brick alphabet. "#" = filled stud cell, "." = empty.
// Every glyph is 5 rows tall; most are 5 columns wide (I is 3).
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
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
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

export function glyphFor(char, tall = false) {
  const g = GLYPHS[char];
  if (!g) return null;
  return tall ? TALL_ROW_MAP.map((r) => g[r]) : g;
}

export function isSupported(char) {
  return Boolean(GLYPHS[char]);
}

export function normalizeName(raw) {
  return String(raw ?? '')
    .toUpperCase()
    .slice(0, 20);
}
