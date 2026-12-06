// "My bricks": how many bricks of each type and colour the user owns, kept in localStorage.
import { useEffect, useState } from 'react';
import { BRICK_COLORS } from './colors.js';

const KEY = 'brick-name-builder-stock';
const MAX = 999;

/** Keep only known colours and whole counts 0..999: { "brick:2x4": { red: 3 } }. */
export function normalizeStock(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [type, counts] of Object.entries(raw)) {
    if (!/^(brick|plate):\d+x\d+$/.test(type) || !counts || typeof counts !== 'object') continue;
    const clean = {};
    for (const c of BRICK_COLORS) {
      if (!(c in counts)) continue;
      const n = Math.min(MAX, Math.max(0, Math.floor(Number(counts[c]) || 0)));
      clean[c] = n;
    }
    if (Object.keys(clean).length) out[type] = clean;
  }
  return out;
}

function load() {
  try {
    return normalizeStock(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function useStock() {
  const [stock, setStock] = useState(load);
  useEffect(() => {
    try {
      if (Object.keys(stock).length) localStorage.setItem(KEY, JSON.stringify(stock));
      else localStorage.removeItem(KEY);
    } catch {
      /* storage unavailable: keep it for this visit only */
    }
  }, [stock]);

  /** Set how many bricks of `type` in `color` the user has (the colour stays listed at 0). */
  const setCount = (type, color, n) =>
    setStock((s) => ({ ...s, [type]: { ...(s[type] ?? {}), [color]: Math.min(MAX, Math.max(0, Math.floor(Number(n) || 0))) } }));

  /** Take a colour off the list of one piece type. */
  const remove = (type, color) =>
    setStock((s) => {
      const counts = { ...(s[type] ?? {}) };
      delete counts[color];
      const next = { ...s, [type]: counts };
      if (!Object.keys(counts).length) delete next[type];
      return next;
    });

  return { stock, setCount, remove, clear: () => setStock({}) };
}
