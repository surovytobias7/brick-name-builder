// Facts quoted on the static pages, computed from the real layout engine so
// the copy never disagrees with the generator.
import { layoutName, STUD_CM, BRICK_CM, PLATE_MAX } from '../src/lib/layout.js';

/** Width in studs actually covered by pieces (3D rows are centred on their strip). */
const spanOf = (pieces) => (pieces.length ? Math.max(...pieces.map((p) => p.x + p.w)) - Math.min(...pieces.map((p) => p.x)) : 0);

/** Stats for a name on the smallest standard baseplate it fits on (one line preferred). */
export function nameStats(name, view, size = 'm', baseplate = 'auto') {
  let model = layoutName(name, { view, size, baseplate });
  // Too long for every standard baseplate: use a custom width (multiple of 8 studs) that fits.
  if (!model.fits && baseplate === 'auto') {
    const w = Math.ceil(model.need.w / 8) * 8;
    const h = Math.max(16, Math.ceil(model.need.h / 8) * 8);
    if (w <= PLATE_MAX) model = layoutName(name, { view, size, baseplate: `${h}x${w}` });
  }
  const widthCm = spanOf(model.plates[0].pieces) * STUD_CM;
  const plate = model.baseplate.replace('x', ' × ');
  const bySize = Object.entries(model.bySize).sort((a, b) => b[1] - a[1]);
  const byColor = Object.entries(model.byColor).sort((a, b) => b[1] - a[1]);
  const perLetter = model.letters.map((l) => ({ char: l.char, count: l.pieces.length }));
  const heightCm = view === 'volume' ? model.layers * BRICK_CM : 0.32;
  return { model, fits: model.fits, plate, widthCm, bySize, byColor, perLetter, heightCm, total: model.totalPieces, plates: model.baseplateCount };
}

/** One letter at each size, for the sizes table on the home pages. */
export function sizeTable() {
  return ['s', 'm', 'l'].map((size) => {
    // H is a standard 5-column letter (M is wider).
    const flat = layoutName('H', { view: 'flat', size });
    const vol = layoutName('H', { view: 'volume', size });
    const fw = spanOf(flat.plates[0].pieces);
    const vw = spanOf(vol.plates[0].pieces);
    return { size: size.toUpperCase(), flatStuds: fw, volStuds: vw, layers: vol.layers };
  });
}

export const cm = (studs) => (studs * STUD_CM).toFixed(1).replace(/\.0$/, '');
export const layersCm = (layers) => (layers * BRICK_CM).toFixed(1);
export const pct = (a, b) => Math.round((a / b) * 100);
