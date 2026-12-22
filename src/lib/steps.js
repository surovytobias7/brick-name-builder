// Building steps for the instruction booklet.
import { miniSteps } from './decoParts.js';

/**
 * All steps: per baseplate, one per letter (flat) or per brick layer (3D). Then, for the
 * ready-made designs, small steps (`mini`) that put each kind of decoration together from
 * its loose pieces, and one last step (`place`) that puts all decorations on the model.
 */
export function buildSteps(model) {
  const steps = [];
  model.plates.forEach((plate, pi) => {
    if (model.view === 'volume') {
      const bricks = plate.pieces.filter((p) => p.kind !== 'deco');
      const decos = plate.pieces.filter((p) => p.kind === 'deco');
      // Each step adds the bricks that can be pressed onto what is already built. A brick
      // with nothing under it yet (held by the layer above) comes in that layer's step.
      const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      const placed = new Set();
      const top = Math.max(-1, ...bricks.map((p) => p.z));
      for (let layer = 0; layer <= top; layer++) {
        const current = [];
        for (let grew = true; grew; ) {
          grew = false;
          for (const p of bricks) {
            if (placed.has(p) || p.z > layer) continue;
            const held = p.z === 0 || [...placed].some((q) => Math.abs(q.z - p.z) === 1 && overlaps(p, q));
            const last = layer === top; // anything still loose goes in the last brick step
            if (held || last) {
              placed.add(p);
              current.push(p);
              grew = true;
            }
          }
        }
        if (current.length) steps.push({ plate: pi, current, done: [...placed] });
      }
      if (decos.length) {
        for (const step of miniSteps(decos)) steps.push({ plate: pi, ...step });
        steps.push({ plate: pi, place: true, current: decos, done: plate.pieces });
      }
    } else {
      const letters = [...new Set(plate.pieces.map((p) => p.letter))].sort((a, b) => a - b);
      for (const li of letters) {
        steps.push({ plate: pi, current: plate.pieces.filter((p) => p.letter === li), done: plate.pieces.filter((p) => p.letter <= li) });
      }
    }
  });
  return steps;
}
