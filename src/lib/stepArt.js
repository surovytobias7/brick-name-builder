// What the picture of one building step shows, for the booklet and the one-page plans alike.
import { baseplateBoxes, piecesToBoxes } from './isoRender.js';
import { placementGuide } from './placementGuide.js';

/** Is this the first step on its baseplate (where the first bricks go down)? */
export function startsPlate(steps, i) {
  return !steps[i].mini && steps.findIndex((s) => s.plate === steps[i].plate) === i;
}

/**
 * Boxes, framing and guide of a brick model's step, ready for renderBoxes.
 * - A decoration put together on its own (`step.mini`) is shown without the baseplate.
 * - The first step on a baseplate is framed on what it shows, so its arrows are large, and
 *   says with numbers where the bricks go.
 * - All other steps are framed on the finished plate, so the scale never jumps.
 */
export function stepScene(model, step, first = false) {
  if (step.mini) {
    const depth = step.frame[0].h;
    return { boxes: piecesToBoxes(step.done, depth), frame: piecesToBoxes(step.frame, depth), overlay: null };
  }
  const plate = model.plates[step.plate];
  const scene = (pieces) => [...baseplateBoxes(plate), ...piecesToBoxes(pieces, model.bp.h)];
  const boxes = scene(step.done);
  const overlay = first ? placementGuide(model, step) : null;
  return { boxes, frame: overlay ? boxes : scene(plate.pieces), overlay };
}

/** Is step `i` of a model of special pieces seen from another side than the step before it? */
export function turnsModel(steps, i) {
  return i > 0 && String(steps[i].view ?? '') !== String(steps[i - 1].view ?? '');
}
