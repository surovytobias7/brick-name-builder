// Facts quoted on the static pages, computed from the real layout engine so
// the copy never disagrees with the generator.
import { layoutName, STUD_CM, BRICK_CM } from '../src/lib/layout.js';

export function nameStats(name, view, size = 'm', baseplate = '16x32') {
  const model = layoutName(name, { view, size, baseplate });
  const maxX = Math.max(0, ...model.plates[0].pieces.map((p) => p.x + p.w));
  const widthCm = model.baseplateCount > 1 ? model.baseplateCount * model.bp.w * STUD_CM : maxX * STUD_CM;
  const bySize = Object.entries(model.bySize).sort((a, b) => b[1] - a[1]);
  const byColor = Object.entries(model.byColor).sort((a, b) => b[1] - a[1]);
  const perLetter = model.letters.map((l) => ({ char: l.char, count: l.pieces.length }));
  const heightCm = view === 'volume' ? model.layers * BRICK_CM : 0.32;
  return { model, widthCm, bySize, byColor, perLetter, heightCm, total: model.totalPieces, plates: model.baseplateCount };
}

/** One letter at each size, for the sizes table on the home pages. */
export function sizeTable() {
  return ['s', 'm', 'l'].map((size) => {
    const flat = layoutName('M', { view: 'flat', size });
    const vol = layoutName('M', { view: 'volume', size });
    const fw = Math.max(...flat.plates[0].pieces.map((p) => p.x + p.w));
    const vw = Math.max(...vol.plates[0].pieces.map((p) => p.x + p.w));
    return { size: size.toUpperCase(), flatStuds: fw, volStuds: vw, layers: vol.layers };
  });
}

export const cm = (studs) => (studs * STUD_CM).toFixed(1).replace(/\.0$/, '');
export const layersCm = (layers) => (layers * BRICK_CM).toFixed(1);
export const pct = (a, b) => Math.round((a / b) * 100);
