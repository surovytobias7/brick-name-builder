import { SIZES, BASEPLATES, plateSpec } from './layout.js';
import { BRICK_COLORS, STYLES, DEFAULT_PALETTE } from './colors.js';

export const DEFAULT_PLATE = '16x32';
export const DEFAULT_CUSTOM = { w: 48, h: 16 };

/**
 * Read generator settings from the query string:
 * ?name=&view=volume&size=s|m|l (default auto)&plate=HxW (standard or custom)
 * &colors=random|layers|letters|stock (default classic)&palette=red-blue&seed=N.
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
    colorMode: q.get('colors') === 'stock' ? 'stock' : 'design',
    style: STYLES.includes(q.get('colors')) ? q.get('colors') : 'classic',
    palette: readPalette(q.get('palette')),
    seed: Math.abs(parseInt(q.get('seed'), 10)) || 1,
  };
}

function readPalette(raw) {
  const list = [...new Set(String(raw ?? '').split('-'))].filter((c) => BRICK_COLORS.includes(c));
  return list.length ? list : DEFAULT_PALETTE;
}

export function writeUrlState({ name, view, size, baseplate, colorMode = 'design', style = 'classic', palette = DEFAULT_PALETTE, seed = 1 }) {
  const q = new URLSearchParams(window.location.search);
  const set = (k, v, def) => (v && v !== def ? q.set(k, v) : q.delete(k));
  set('name', name.trim(), '');
  set('view', view, '');
  set('size', size, 'auto');
  set('plate', baseplate, DEFAULT_PLATE);
  const design = colorMode !== 'stock';
  set('colors', design ? style : 'stock', 'classic');
  set('palette', design ? palette.join('-') : '', DEFAULT_PALETTE.join('-'));
  set('seed', design && style === 'random' ? String(seed) : '', '1');
  const qs = q.toString();
  const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', url);
}
