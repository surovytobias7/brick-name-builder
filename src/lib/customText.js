// Optional custom text for the instruction booklet, remembered in localStorage.
import { useEffect, useState } from 'react';

const KEY = 'brick-name-builder-custom-text';
export const LIMITS = { dedication: 70, note: 700 };
const EMPTY = { dedication: '', note: '' };

/** Strip characters the PDF fonts cannot draw (emoji, other astral-plane symbols). */
export function cleanText(s, max) {
  return String(s ?? '')
    .replace(/[\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/[\uFE0E\uFE0F\u200D]/g, '')
    .slice(0, max);
}

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v ? { dedication: cleanText(v.dedication, LIMITS.dedication), note: cleanText(v.note, LIMITS.note) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function useCustomText() {
  const [custom, setCustom] = useState(load);
  useEffect(() => {
    try {
      if (custom.dedication || custom.note) localStorage.setItem(KEY, JSON.stringify(custom));
      else localStorage.removeItem(KEY);
    } catch {
      /* storage unavailable: keep it for this visit only */
    }
  }, [custom]);
  const update = (field, value) => setCustom((c) => ({ ...c, [field]: cleanText(value, LIMITS[field]) }));
  const clear = () => setCustom(EMPTY);
  return { custom, update, clear };
}
