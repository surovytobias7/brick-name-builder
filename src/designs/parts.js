// Library of special pieces for ready-made models that are not just bricks on a base
// (slopes, curved slopes, wedge plates, brackets, round tiles, stars…). Plain data only:
// each piece type describes its shape as simple solids, so the 3D view, the instruction
// renders and the tests all use the same geometry.
//
// Units are studs: 1 = one stud (8 mm), a brick is 1.2 tall, a plate 0.4.
// Local axes of a piece: x right, y up (the way its studs point), z towards the viewer.
// A piece's nominal box starts at the origin: x 0..w, y 0..h, z 0..d.
//
// Solids:
//   { t: 'box', min: [x, y, z], max: [x, y, z] }
//   { t: 'prism', axis: 'x' | 'y' | 'z', pts: [[a, b], …], from, to }
//       a polygon extruded along `axis`; its points are (z, y) for 'x', (x, z) for 'y', (x, y) for 'z'
//   { t: 'cyl', axis: 'y', c: [x, y, z], r, h }   base centre, radius, height
//   { t: 'loft', secs: [[x, y0, y1, z0, z1], …] }
//       upright rectangles y0..y1 × z0..z1 along x (from small to large), joined by straight
//       faces; two sections at the same x make a step in the bottom
// Any solid may carry `color` to override the piece colour (printed details).
// Studs: { c: [x, y, z], dir: 'y' | 'z' } at the base of the stud.

export const BRICK_H = 1.2;
export const PLATE_H = 0.4;
export const STUD_R = 0.3;
export const STUD_H = 0.18;

const studGrid = (w, d, y) => {
  const out = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) out.push({ c: [x + 0.5, y, z + 0.5], dir: 'y' });
  return out;
};

const box = (w, h, d) => ({ t: 'box', min: [0, 0, 0], max: [w, h, d] });

/** Points of an arc around (cx, cy), from angle a0 to a1 (radians), `n` segments. */
function arc(cx, cy, r, a0, a1, n = 16) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

/** Mirror points of a 1x1 / 2x2 footprint so a corner given as [sx, sz] (0 or 1) lands there. */
const mirror = (pts, size, [fx, fz]) => pts.map(([x, z]) => [fx ? size - x : x, fz ? size - z : z]);

/**
 * Piece types. `size` is the nominal box [w, h, d]; `name` is the Slovak name (feminine,
 * so a colour adjective can follow it); `part` the standard design ID where known.
 */
export const PART_TYPES = {
  brick: {
    name: ({ w, d }) => `kocka ${Math.min(w, d)}×${Math.max(w, d)}`,
    part: ({ w, d }) => ({ '1x2': '3004', '2x2': '3003', '1x1': '3005', '1x4': '3010', '2x4': '3001' })[`${Math.min(w, d)}x${Math.max(w, d)}`] ?? '',
    shape: ({ w, d }) => ({ size: [w, BRICK_H, d], solids: [box(w, BRICK_H, d)], studs: studGrid(w, d, BRICK_H) }),
  },
  plate: {
    name: ({ w, d }) => `platnička ${Math.min(w, d)}×${Math.max(w, d)}`,
    part: ({ w, d }) => ({ '1x2': '3023', '2x3': '3021', '2x4': '3020', '4x4': '3031', '2x2': '3022', '1x1': '3024' })[`${Math.min(w, d)}x${Math.max(w, d)}`] ?? '',
    shape: ({ w, d }) => ({ size: [w, PLATE_H, d], solids: [box(w, PLATE_H, d)], studs: studGrid(w, d, PLATE_H) }),
  },
  palisade: {
    name: ({ w, d }) => `kocka ${Math.min(w, d)}×${Math.max(w, d)} s motívom kmeňov`,
    part: () => '30136',
    // A 1x2 brick shaped like two logs side by side: each long side is two shallow curves,
    // meeting in a groove in the middle (LDraw 30136). `w` × `d` is 1x2 or 2x1.
    shape: ({ w, d }) => {
      // One bulge over 0..1 along the brick, from 0.35 off the middle at its ends to 0.495.
      const bulge = Array.from({ length: 11 }, (_, i) => {
        const a = ((10 - i) * Math.PI) / 20;
        return [0.5 + (Math.cos(a) - Math.sin(a)) / 2, 0.35 * (Math.cos(a) + Math.sin(a))];
      });
      const side = [...bulge, ...bulge.slice(1).map(([u, v]) => [u + 1, v])];
      const round = [...side.map(([u, v]) => [u, 0.5 + v]), ...[...side].reverse().map(([u, v]) => [u, 0.5 - v])];
      const pts = w > d ? round : round.map(([u, v]) => [v, u]);
      return { size: [w, BRICK_H, d], solids: [{ t: 'prism', axis: 'y', pts, from: 0, to: BRICK_H }], studs: studGrid(w, d, BRICK_H) };
    },
  },
  tile: {
    name: ({ w, d }) => `hladká dlaždica ${Math.min(w, d)}×${Math.max(w, d)}`,
    part: ({ w, d }) => ({ '1x2': '3069', '1x1': '3070', '2x2': '3068' })[`${Math.min(w, d)}x${Math.max(w, d)}`] ?? '',
    shape: ({ w, d }) => ({ size: [w, PLATE_H, d], solids: [box(w, PLATE_H, d)], studs: [] }),
  },
  roundPlate: {
    name: () => 'okrúhla platnička 1×1',
    part: () => '6141',
    shape: () => ({
      size: [1, PLATE_H, 1],
      solids: [{ t: 'cyl', axis: 'y', c: [0.5, 0, 0.5], r: 0.48, h: PLATE_H }],
      studs: [{ c: [0.5, PLATE_H, 0.5], dir: 'y' }],
    }),
  },
  eyeTile: {
    name: () => 'okrúhla dlaždica 1×1 s okom',
    part: () => '98138pr9981',
    // White round tile, a big black iris and two white glints towards the top right
    // (local -z is "up" once the tile is turned to face the viewer).
    shape: () => ({
      size: [1, PLATE_H, 1],
      solids: [
        { t: 'cyl', axis: 'y', c: [0.5, 0, 0.5], r: 0.48, h: PLATE_H },
        { t: 'cyl', axis: 'y', c: [0.5, PLATE_H, 0.5], r: 0.36, h: 0.02, color: 'black' },
        { t: 'cyl', axis: 'y', c: [0.62, PLATE_H + 0.02, 0.37], r: 0.13, h: 0.02, color: 'white' },
        { t: 'cyl', axis: 'y', c: [0.4, PLATE_H + 0.02, 0.66], r: 0.06, h: 0.02, color: 'white' },
      ],
      studs: [],
    }),
  },
  quarterTile: {
    name: () => 'dlaždica štvrťkruh 1×1',
    part: () => '25269',
    // `round`: the corner [sx, sz] that is rounded off; the square corner is opposite it.
    shape: ({ round }) => {
      const pts = mirror([[1, 1], ...arc(1, 1, 1, Math.PI, Math.PI * 1.5)], 1, round);
      return { size: [1, PLATE_H, 1], solids: [{ t: 'prism', axis: 'y', pts, from: 0, to: PLATE_H }], studs: [] };
    },
  },
  wedgePlate: {
    name: () => 'klinová platnička 2×4',
    part: () => '51739',
    // 4 wide along the back (local z = 0), 2 along the front, both sides cut (straight for the
    // last fifth of a stud); a 2x2 block of studs in the middle.
    shape: () => ({
      size: [4, PLATE_H, 2],
      solids: [{ t: 'prism', axis: 'y', pts: [[0, 0], [4, 0], [3, 1.8], [3, 2], [1, 2], [1, 1.8]], from: 0, to: PLATE_H }],
      studs: [[1.5, 0.5], [2.5, 0.5], [1.5, 1.5], [2.5, 1.5]].map(([x, z]) => ({ c: [x, PLATE_H, z], dir: 'y' })),
    }),
  },
  wedgedBrick: {
    // Left and right are different parts: mirroring the cut on one axis swaps them. As in
    // LDraw, the left one (29120) has the curved side on the left seen from its tip, so
    // tip at +x and curve at z = 0 (`cut` [1, 0]) is the left part.
    name: ({ cut }) => `klinová kocka 1×2 so zrezaným koncom, ${cut[0] === cut[1] ? 'pravá' : 'ľavá'}`,
    part: ({ cut }) => (cut[0] === cut[1] ? '29119' : '29120'),
    key: ({ cut }) => ({ hand: cut[0] === cut[1] ? 'R' : 'L' }),
    // A curved slope, 2 long (x), 1 wide (z): its smooth top bends down from the wide end to a
    // thin tip, and over the tip half one long side is cut off at 45 degrees (LDraw 29120; the
    // real tip ends a bit short of the second stud). Underneath, the tip half reaches down to
    // the bottom, while the wide half is raised by a plate, its stud holder clipping onto a
    // plate under it. `cut`: [sx, sz], the tip is at x = 2 * sx and the cut side at z = sz (so
    // [1, 0] is the part as listed below).
    shape: ({ cut }) => {
      const top = [[0, 0.8], [0.37, 0.783], [0.73, 0.73], [1, 0.664], [1, 0.664], [1.08, 0.644], [1.41, 0.526], [1.72, 0.377], [1.85, 0.295]];
      const secs = top.map(([x, y], i) => {
        const off = Math.max(0, x - 1);
        return [cut[0] ? x : 2 - x, i < 4 ? PLATE_H : 0, y, cut[1] ? 0 : off, cut[1] ? 1 - off : 1];
      });
      return { size: [2, 0.8, 1], solids: [{ t: 'loft', secs: cut[0] ? secs : secs.reverse() }], studs: [] };
    },
  },
  invSlope: {
    name: ({ d = 2 }) => `obrátená šikmá kocka 2×${d}`,
    part: ({ d = 2 }) => (d === 1 ? '3665' : '3660'),
    // 2 long (x), `d` studs wide (z). It sits on studs only at x 0..1; the slope rises towards x = 2.
    shape: ({ d = 2 }) => ({
      size: [2, BRICK_H, d],
      solids: [{ t: 'prism', axis: 'z', pts: [[0, 0], [1, 0], [2, 1], [2, BRICK_H], [0, BRICK_H]], from: 0, to: d }],
      studs: studGrid(2, d, BRICK_H),
    }),
  },
  curvedSlope: {
    name: ({ d }) => `zahnutá šikmá kocka ${d}×2`,
    part: ({ d }) => (d === 1 ? '11477' : '15068'),
    // 2 long (x), `d` wide (z), 2/3 of a brick tall; `high`: the end that is tall ('left' | 'right').
    shape: ({ d, high }) => {
      const H = 0.8;
      const lip = 0.18;
      const curve = Array.from({ length: 17 }, (_, i) => {
        const t = i / 16;
        return [2 - 2 * t, lip + (H - lip) * Math.cos((t * Math.PI) / 2)];
      });
      let pts = [[0, 0], [2, 0], ...curve];
      if (high === 'left') pts = pts.map(([x, y]) => [2 - x, y]);
      return { size: [2, H, d], solids: [{ t: 'prism', axis: 'z', pts, from: 0, to: d }], studs: [] };
    },
  },
  curvedTop: {
    name: () => 'zaoblená kocka 1×2 s výstupkom',
    part: () => '5841',
    // 2 long (x), 1 wide (z): a flat end one plate thick with a stud, raised by a plate, next to
    // a brick-high end whose top is a quarter circle falling outwards (LDraw 5841). `high`: the
    // tall rounded end ('left' | 'right').
    shape: ({ high }) => {
      const right = [[0, PLATE_H], [1, PLATE_H], [1, 0], [2, 0], ...arc(1, 0.2, 1, 0, Math.PI / 2), [1, 0.8], [0, 0.8]];
      const pts = high === 'left' ? right.map(([x, y]) => [2 - x, y]).reverse() : right;
      return { size: [2, BRICK_H, 1], solids: [{ t: 'prism', axis: 'z', pts, from: 0, to: 1 }], studs: [{ c: [high === 'left' ? 1.5 : 0.5, 0.8, 0.5], dir: 'y' }] };
    },
  },
  curvedBrick: {
    name: () => 'zahnutá kocka 3×1 s vykrojením',
    part: () => '70681',
    // 3 long (x), 1 wide (z): a 1x1 end with a stud, its top a brick above the bottom, then a
    // hollow curve down to a thin tip. Under the tall end the stud holder is raised by a plate,
    // so the tall end sits on a plate while the rest reaches down beside it (LDraw 70681).
    // `high`: the tall end ('left' | 'right').
    shape: ({ high }) => {
      const curve = Array.from({ length: 17 }, (_, i) => {
        const t = i / 16;
        return [1 + 2 * t, 0.3 + 0.9 * (1 - t) ** 2];
      });
      let pts = [[0, PLATE_H], [1, PLATE_H], [1, 0], [3, 0], ...[...curve].reverse(), [0, BRICK_H]];
      let stud = 0.5;
      if (high === 'right') {
        pts = pts.map(([x, y]) => [3 - x, y]).reverse();
        stud = 2.5;
      }
      return { size: [3, BRICK_H, 1], solids: [{ t: 'prism', axis: 'z', pts, from: 0, to: 1 }], studs: [{ c: [stud, BRICK_H, 0.5], dir: 'y' }] };
    },
  },
  bracket: {
    name: () => 'rohová spojka 1×2 – 2×2',
    part: () => '99207',
    // A 1x2 plate (studs up) with a thin 2x2 upright in front of its front edge, studs to the
    // front (as in LDraw: the upright's back is flush with the plate's front edge, its studs
    // start a fifth of a stud further on).
    shape: () => {
      const T = 0.2;
      return {
        size: [2, 2, 1 + T],
        solids: [
          { t: 'box', min: [0, 0, 0], max: [2, PLATE_H, 1] },
          { t: 'box', min: [0, 0, 1], max: [2, 2, 1 + T] },
        ],
        studs: [
          ...studGrid(2, 1, PLATE_H),
          ...[[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]].map(([x, y]) => ({ c: [x, y, 1 + T], dir: 'z' })),
        ],
      };
    },
  },
  jumper: {
    name: () => 'posunovacia platnička 1×2',
    part: () => '15573',
    shape: () => ({ size: [2, PLATE_H, 1], solids: [box(2, PLATE_H, 1)], studs: [{ c: [1, PLATE_H, 0.5], dir: 'y' }] }),
  },
  muzzle: {
    name: () => 'polkruhová platnička 1×2 s výstupkom v strede',
    part: () => '1745',
    // Flat along the back (local z = 0), a half circle towards the front; one stud in the middle.
    shape: () => {
      // A hair wider than the box: the studs under it reach right to its rim and would show through.
      const pts = arc(1, 0, 1.015, 0, Math.PI, 32);
      return { size: [2, PLATE_H, 1], solids: [{ t: 'prism', axis: 'y', pts, from: 0, to: PLATE_H }], studs: [{ c: [1, PLATE_H, 0.45], dir: 'y' }] };
    },
  },
  roundCorner: {
    name: () => 'rohová platnička 2×2 zaoblená',
    part: () => '79491',
    // An L of three cells with its elbow rounded and a stud on each arm, none on the elbow
    // (LDraw 79491); `missing`: the cell [mx, mz] left out, the elbow is the opposite one.
    shape: ({ missing }) => {
      const base = [[1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2], ...arc(1, 1, 1, Math.PI, Math.PI * 1.5).slice(0, -1)];
      const pts = mirror(base, 2, missing.map((v) => 1 - v));
      const cell = (s) => [Math.floor(s.c[0]), Math.floor(s.c[2])];
      const studs = studGrid(2, 2, PLATE_H).filter((s) => {
        const [x, z] = cell(s);
        return (x === missing[0]) !== (z === missing[1]);
      });
      return { size: [2, PLATE_H, 2], solids: [{ t: 'prism', axis: 'y', pts, from: 0, to: PLATE_H }], studs };
    },
  },
  star: {
    name: () => 'hviezdička',
    part: () => '11609',
    // A flat five-pointed star clipped onto a stud.
    shape: () => {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 0.22 : 0.5;
        return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r];
      });
      return { size: [1, 0.26, 1], solids: [{ t: 'prism', axis: 'y', pts, from: 0, to: 0.26 }], studs: [] };
    },
  },
};

/** Geometry of one piece type with its parameters. */
export function partShape(type, params = {}) {
  const def = PART_TYPES[type];
  if (!def) throw new Error(`unknown piece type ${type}`);
  return def.shape(params);
}

/** Parameters that only turn or mirror a piece: the same real part either way. */
const ORIENTATION = new Set(['cut', 'round', 'high', 'missing']);

/**
 * Key that tells piece kinds apart in a parts list (type and size, no colour). Turned or
 * mirrored copies of one part (a 1x2 lying either way, a corner cut left or right) share it.
 */
export function partKey(type, params = {}) {
  const def = PART_TYPES[type];
  if (def?.key) params = { ...params, ...def.key(params) };
  const sized = 'w' in params && 'd' in params ? { ...params, w: Math.min(params.w, params.d), d: Math.max(params.w, params.d) } : params;
  const p = Object.entries(sized)
    .filter(([k]) => !ORIENTATION.has(k))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('') : v}`)
    .join(',');
  return p ? `${type}:${p}` : type;
}

// ---- Placement: quarter turns, then moved so the turned box starts at `at` ----

/** Turn a point by quarter turns [rx, ry, rz], applied z first, then y, then x (three.js 'XYZ'). */
export function turn([x, y, z], [rx = 0, ry = 0, rz = 0] = []) {
  const rot = (a, b, q) => {
    let [u, v] = [a, b];
    for (let i = 0; i < ((q % 4) + 4) % 4; i++) [u, v] = [-v, u];
    return [u, v];
  };
  [x, y] = rot(x, y, rz);
  [z, x] = rot(z, x, ry);
  [y, z] = rot(y, z, rx);
  return [x, y, z];
}

function turnedBox(min, max, rot) {
  const pts = [];
  for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) pts.push(turn([x, y, z], rot));
  return {
    min: [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))),
    max: [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i]))),
  };
}

/**
 * Where a placed piece ends up: the turn and the offset to apply after it, and its
 * world box (nominal size). `piece` = { type, params, rot, at }.
 */
export function placement(piece) {
  const shape = partShape(piece.type, piece.params);
  const rot = piece.rot ?? [0, 0, 0];
  const nominal = turnedBox([0, 0, 0], shape.size, rot);
  const offset = [0, 1, 2].map((i) => piece.at[i] - nominal.min[i]);
  const world = (p) => turn(p, rot).map((v, i) => v + offset[i]);
  return { shape, rot, offset, world, box: { min: [...piece.at], max: [0, 1, 2].map((i) => piece.at[i] + nominal.max[i] - nominal.min[i]) } };
}

/** Undo `turn`: the same quarter turns backwards, x first, then y, then z. */
function turnBack([x, y, z], [rx = 0, ry = 0, rz = 0] = []) {
  const rot = (a, b, q) => {
    let [u, v] = [a, b];
    for (let i = 0; i < ((q % 4) + 4) % 4; i++) [u, v] = [v, -u];
    return [u, v];
  };
  [y, z] = rot(y, z, rx);
  [z, x] = rot(z, x, ry);
  [x, y] = rot(x, y, rz);
  return [x, y, z];
}

/** Is (a, b) inside the polygon `pts` (even-odd rule)? */
function inPolygon(a, b, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ai, bi] = pts[i];
    const [aj, bj] = pts[j];
    if (bi > b !== bj > b && a < ((aj - ai) * (b - bi)) / (bj - bi) + ai) inside = !inside;
  }
  return inside;
}

/** Is (x, y, z) inside a 'loft' solid? */
function inLoft(x, y, z, secs) {
  for (let i = 1; i < secs.length; i++) {
    const [a, b] = [secs[i - 1], secs[i]];
    if (x <= a[0] || x > b[0]) continue;
    const t = (x - a[0]) / (b[0] - a[0]);
    const [, y0, y1, z0, z1] = a.map((v, k) => v + (b[k] - v) * t);
    return y > y0 && y < y1 && z > z0 && z < z1;
  }
  return false;
}

/**
 * A test for world points inside one of a placed piece's solids (printed details left
 * out). Build it once per piece when testing many points.
 */
export function containsTest(piece) {
  const { shape, rot, offset } = placement(piece);
  return (point) => {
    const [x, y, z] = turnBack(point.map((v, i) => v - offset[i]), rot);
    return shape.solids.some((s) => {
      if (s.color) return false;
      if (s.t === 'box') return x > s.min[0] && x < s.max[0] && y > s.min[1] && y < s.max[1] && z > s.min[2] && z < s.max[2];
      if (s.t === 'cyl') return y > s.c[1] && y < s.c[1] + s.h && (x - s.c[0]) ** 2 + (z - s.c[2]) ** 2 < s.r ** 2;
      if (s.t === 'loft') return inLoft(x, y, z, s.secs);
      const [along, a, b] = { x: [x, z, y], y: [y, x, z], z: [z, x, y] }[s.axis];
      return along > s.from && along < s.to && inPolygon(a, b, s.pts);
    });
  };
}

/** Is a world point inside one of a placed piece's solids (printed details left out)? */
export function pieceContains(piece, point) {
  return containsTest(piece)(point);
}

/** World boxes of a placed piece's solids (studs left out: they plug into other pieces). */
export function solidBoxes(piece) {
  const { shape, rot, offset } = placement(piece);
  return shape.solids.map((s) => {
    let min;
    let max;
    if (s.t === 'box') [min, max] = [s.min, s.max];
    else if (s.t === 'loft') {
      const all = (k, pick) => pick(...s.secs.map((sec) => sec[k]));
      [min, max] = [[all(0, Math.min), all(1, Math.min), all(3, Math.min)], [all(0, Math.max), all(2, Math.max), all(4, Math.max)]];
    } else if (s.t === 'cyl') [min, max] = [[s.c[0] - s.r, s.c[1], s.c[2] - s.r], [s.c[0] + s.r, s.c[1] + s.h, s.c[2] + s.r]];
    else {
      const as = s.pts.map((p) => p[0]);
      const bs = s.pts.map((p) => p[1]);
      const [a0, a1, b0, b1] = [Math.min(...as), Math.max(...as), Math.min(...bs), Math.max(...bs)];
      if (s.axis === 'z') [min, max] = [[a0, b0, s.from], [a1, b1, s.to]];
      else if (s.axis === 'y') [min, max] = [[a0, s.from, b0], [a1, s.to, b1]];
      else [min, max] = [[s.from, b0, a0], [s.to, b1, a1]];
    }
    const b = turnedBox(min, max, rot);
    return { min: b.min.map((v, i) => v + offset[i]), max: b.max.map((v, i) => v + offset[i]), print: Boolean(s.color) };
  });
}

/** World positions and directions of a placed piece's studs. */
export function worldStuds(piece) {
  const { shape, rot, world } = placement(piece);
  return shape.studs.map((s) => {
    const dir = turn(s.dir === 'z' ? [0, 0, 1] : [0, 1, 0], rot);
    return { c: world(s.c), dir };
  });
}
