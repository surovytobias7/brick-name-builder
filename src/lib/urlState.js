import { SIZES, BASEPLATES, plateSpec } from './layout.js';

export const DEFAULT_PLATE = '16x32';
export const DEFAULT_CUSTOM = { w: 48, h: 16 };

/**
 * Read generator settings from the query string:
 * ?name=&view=volume&size=s|m|l (default auto)&plate=HxW (standard or custom).
 */
export function readUrlState(search = window.location.search) {
  const q = new URLSearchParams(search);
  const size = q.get('size');
  const plate = plateSpec(q.get('plate'));
  const custom = plate && !(plate.key in BASEPLATES);
  return {
    name: (q.get('name') ?? '').toUpperCase().slice(0, 20),
    view: q.get('view') === 'volume' ? 'volume' : q.get('view') === 'flat' ? 'flat' : null,
    size: SIZES.includes(size) ? size : 'auto',
    plateChoice: custom ? 'custom' : plate?.key ?? DEFAULT_PLATE,
    customPlate: custom ? { w: plate.w, h: plate.h } : DEFAULT_CUSTOM,
  };
}

export function writeUrlState({ name, view, size, baseplate }) {
  const q = new URLSearchParams(window.location.search);
  const set = (k, v, def) => (v && v !== def ? q.set(k, v) : q.delete(k));
  set('name', name.trim(), '');
  set('view', view, '');
  set('size', size, 'auto');
  set('plate', baseplate, DEFAULT_PLATE);
  const qs = q.toString();
  const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', url);
}
