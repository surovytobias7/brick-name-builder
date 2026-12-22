// What the decorations of the ready-made designs are made of, and how their pieces go
// together. Pure data: used by the building steps, the piece list and the step pictures.
//
// Positions are in studs, measured from the middle of the decoration's footprint:
//   dx  to the right,  dd  away from the viewer,  lift  up from the stud it stands on.

/** World angle (x right, d away) that points straight down on the page in the step pictures. */
export const FRONT_ANGLE = -0.93;

/** Flower stem: its foot sinks into the round plate; the arms start at the neck (heights on the bouquet). */
export const STEM_LIFT = 0.2;
export const STEM_NECK = 0.72;

/** Tips of the six arms on the assembled bouquet: a loose dome of flowers, as on the real one. */
export const STEM_TIPS = [
  [180, 1.05, 1.6],
  [120, 0.85, 1.85],
  [-120, 0.85, 1.85],
  [60, 1.1, 1.2],
  [-60, 1.1, 1.2],
  [0, 0.8, 1.42],
].map(([turn, r, y]) => {
  const a = FRONT_ANGLE + (turn * Math.PI) / 180;
  return [r * Math.cos(a), y, r * Math.sin(a)];
});

/** The tap: height of the middle of its head above its foot, and how far the head reaches forward. */
export const TAP_HEAD = 0.95;
export const TAP_FACE = 0.26;

const UP = [0, 1, 0];
/** Towards the front of the model: the side the gauge faces. */
const FRONT = [0, 0, -1];

/**
 * One loose piece. `raise` is how far it floats from its place, along `pull`, in the step that
 * adds it; `axis` is where its stud points; `span` is the footprint of the whole decoration.
 */
function part(of, shape, color, { size = 1, span = 1, dx = 0, dd = 0, lift = 0, axis = UP, pull = UP, raise = 0 } = {}) {
  return { kind: 'deco', shape, color, x: 0, y: 0, z: 0, w: size, h: size, of, span, dx, dd, lift, axis, pull, raise };
}

/** How far the tip of an arm reaches into its flower. */
export const FLOWER_SINK = 0.32;

function bouquetFlower(color, [x, y, d]) {
  const r = Math.hypot(x, d);
  const rise = y - STEM_NECK;
  const len = Math.hypot(r, rise);
  // The flowers look up more than the arms do, so every one shows its face.
  const lean = Math.atan2(r, rise) * 0.42;
  const axis = [(x / r) * Math.sin(lean), Math.cos(lean), (d / r) * Math.sin(lean)];
  // The front arm points at the viewer: its flower waits beside the round plate, not over its arm.
  const front = Math.abs(Math.atan2(d, x) - FRONT_ANGLE) < 0.01;
  return part('bouquet', 'flower', color, {
    dx: x - axis[0] * FLOWER_SINK,
    lift: y - axis[1] * FLOWER_SINK,
    dd: d - axis[2] * FLOWER_SINK,
    axis,
    pull: front ? [Math.cos(FRONT_ANGLE - 0.62), 0, Math.sin(FRONT_ANGLE - 0.62)] : [x / len, rise / len, d / len],
    raise: front ? 1.6 : 0.8,
  });
}

/** Decorations made of several pieces: the pieces each building step adds, bottom piece first. */
const BUILDS = {
  bouquet: (color) => [
    [part('bouquet', 'roundplate', 'stemgreen'), part('bouquet', 'stem', 'stemgreen', { lift: STEM_LIFT, raise: 0.95 })],
    STEM_TIPS.map((tip) => bouquetFlower(color, tip)),
  ],
  sunflower: (color) => [[part('sunflower', 'leaves', 'leafgreen'), part('sunflower', 'bigflower', color, { lift: 0.36, raise: 0.95 })]],
  dial: (color) => [
    [part('dial', 'studtile', color, { size: 2, span: 2 }), part('dial', 'tap', 'black', { span: 2, lift: 0.4, raise: 0.75 })],
    [part('dial', 'gauge', 'lightgrey', { span: 2, lift: 0.4 + TAP_HEAD, dd: -TAP_FACE, axis: FRONT, pull: FRONT, raise: 0.95 })],
  ],
};

/** True for decorations that are put together from several pieces. */
export const isBuilt = (shape) => Boolean(BUILDS[shape]);

/** Pieces of one decoration by building step, all in their final place. */
export function buildStages(shape, color) {
  // `room` keeps space in the picture for pieces shown floating, so all steps share one frame.
  return (BUILDS[shape]?.(color) ?? []).map((stage) => stage.map((p) => ({ ...p, raise: 0, room: p.raise })));
}

/** Every loose piece one decoration needs (a single-piece decoration is its own piece). */
export function looseParts({ shape, color, w = 1, h = 1 }) {
  return isBuilt(shape) ? buildStages(shape, color).flat() : [{ kind: 'deco', shape, color, x: 0, y: 0, z: 0, w, h }];
}

/** Small building steps for the decorations on one plate; equal decorations are built once, `times` over. */
export function miniSteps(decos) {
  const kinds = new Map();
  for (const p of decos) {
    if (!isBuilt(p.shape)) continue;
    const key = `${p.shape}:${p.color}`;
    const kind = kinds.get(key) ?? { shape: p.shape, color: p.color, times: 0 };
    kind.times += 1;
    kinds.set(key, kind);
  }
  return [...kinds.values()].flatMap(({ shape, color, times }) => {
    const stages = buildStages(shape, color);
    const frame = stages.flat();
    return stages.map((stage, i) => {
      const current = stage.map((p) => ({ ...p, raise: p.room }));
      return { mini: true, times, current, done: [...stages.slice(0, i).flat(), ...current], frame };
    });
  });
}
