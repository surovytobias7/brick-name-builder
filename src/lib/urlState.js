import { SIZES, BASEPLATES } from './layout.js';

/** Read generator settings from the query string (?name=&view=volume&size=&plate=). */
export function readUrlState(search = window.location.search) {
  const q = new URLSearchParams(search);
  const size = q.get('size');
  const plate = q.get('plate');
  return {
    name: (q.get('name') ?? '').toUpperCase().slice(0, 20),
    view: q.get('view') === 'volume' ? 'volume' : q.get('view') === 'flat' ? 'flat' : null,
    size: SIZES.includes(size) ? size : 'm',
    baseplate: plate in BASEPLATES ? plate : '16x32',
  };
}

export function writeUrlState({ name, view, size, baseplate }) {
  const q = new URLSearchParams(window.location.search);
  const set = (k, v, def) => (v && v !== def ? q.set(k, v) : q.delete(k));
  set('name', name.trim(), '');
  set('view', view, '');
  set('size', size, 'm');
  set('plate', baseplate, '16x32');
  const qs = q.toString();
  const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', url);
}
