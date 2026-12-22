// User texts for the instruction booklet, remembered in localStorage.
import { useEffect, useState } from 'react';

export const CUSTOM_TEXT_KEY = 'brick-name-builder-custom-text';
const KEY = CUSTOM_TEXT_KEY;

export const LIMITS = {
  coverTitle: 40,
  coverSubtitle: 80,
  dedication: 70,
  noteTitle: 60,
  note: 700,
  tipsTitle: 60,
  tip: 140,
  stepNote: 200,
  finalCaption: 60,
  partsTitle: 60,
  backText: 120,
};
export const MAX_TIPS = 6;

export const EMPTY_CUSTOM = {
  coverTitle: '',
  coverSubtitle: '',
  dedication: '',
  noteEnabled: false,
  noteTitle: '',
  note: '',
  tipsTitle: '',
  tips: null, // null = default tips; otherwise the user's own list
  stepNotes: {},
  finalCaption: '',
  partsTitle: '',
  backText: '',
};

/** Strip characters the PDF fonts cannot draw (emoji, other astral-plane symbols). */
export function cleanText(s, max) {
  return String(s ?? '')
    .replace(/[\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/[︎️‍]/g, '')
    .slice(0, max);
}

/** Validate whatever is stored (also older versions that only had dedication + note). */
export function normalizeCustom(raw) {
  const v = raw && typeof raw === 'object' ? raw : {};
  const out = { ...EMPTY_CUSTOM };
  for (const k of ['coverTitle', 'coverSubtitle', 'dedication', 'noteTitle', 'note', 'tipsTitle', 'finalCaption', 'partsTitle', 'backText']) {
    out[k] = cleanText(v[k], LIMITS[k]);
  }
  out.noteEnabled = Boolean(v.noteEnabled || out.note);
  out.tips = Array.isArray(v.tips) ? v.tips.slice(0, MAX_TIPS).map((x) => cleanText(x, LIMITS.tip)) : null;
  out.stepNotes = {};
  if (v.stepNotes && typeof v.stepNotes === 'object') {
    for (const [k, txt] of Object.entries(v.stepNotes)) {
      const n = Number(k);
      const clean = cleanText(txt, LIMITS.stepNote);
      if (Number.isInteger(n) && n > 0 && n < 1000 && clean) out.stepNotes[n] = clean;
    }
  }
  return out;
}

/** Number of texts that differ from the defaults (shown as a badge). */
export function countCustom(c) {
  let n = 0;
  for (const k of ['coverTitle', 'coverSubtitle', 'dedication', 'noteTitle', 'note', 'tipsTitle', 'finalCaption', 'partsTitle', 'backText']) if (c[k].trim()) n += 1;
  if (c.noteEnabled && !c.note.trim()) n += 1;
  if (c.tips) n += 1;
  n += Object.keys(c.stepNotes).length;
  return n;
}

// Last texts per key for this visit. They win over localStorage while the latest
// edit could not be saved there (storage blocked or full).
const memory = new Map();
const unsaved = new Set();

function load(key) {
  if (unsaved.has(key)) return memory.get(key);
  try {
    return normalizeCustom(JSON.parse(localStorage.getItem(key) ?? 'null'));
  } catch {
    return memory.get(key) ?? { ...EMPTY_CUSTOM };
  }
}

/** The texts as last edited, for a download outside the component that edits them. */
export const loadCustomText = load;

/**
 * Booklet texts kept under `storageKey` (the generator's by default; each ready-made
 * design has its own). Mount a new component for a new key.
 */
export function useCustomText(storageKey = KEY) {
  const [custom, setCustom] = useState(() => load(storageKey));
  useEffect(() => {
    memory.set(storageKey, custom);
    try {
      if (countCustom(custom)) localStorage.setItem(storageKey, JSON.stringify(custom));
      else localStorage.removeItem(storageKey);
      unsaved.delete(storageKey);
    } catch {
      unsaved.add(storageKey); // keep it for this visit only
    }
  }, [custom, storageKey]);
  // Another browser tab saved these texts: take its copy, so our next edit builds on it.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== storageKey) return;
      try {
        setCustom(normalizeCustom(JSON.parse(e.newValue ?? 'null')));
      } catch {
        /* unreadable value: keep ours */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey]);

  const api = {
    custom,
    /** Set a plain text field. */
    set: (field, value) => setCustom((c) => ({ ...c, [field]: cleanText(value, LIMITS[field]) })),
    setNoteEnabled: (on) => setCustom((c) => ({ ...c, noteEnabled: on, ...(on ? {} : { note: '', noteTitle: '' }) })),
    /** `edit` gets the user's own list (null = the default tips) and returns the new one. */
    editTips: (edit) => setCustom((c) => ({ ...c, tips: edit(c.tips).slice(0, MAX_TIPS).map((x) => cleanText(x, LIMITS.tip)) })),
    setStepNote: (step, value) =>
      setCustom((c) => {
        const stepNotes = { ...c.stepNotes };
        const clean = cleanText(value, LIMITS.stepNote);
        if (clean) stepNotes[step] = clean;
        else delete stepNotes[step];
        return { ...c, stepNotes };
      }),
    /** Reset the fields that belong to one page type. */
    resetFields: (fields) =>
      setCustom((c) => {
        const next = { ...c };
        for (const f of fields) next[f] = EMPTY_CUSTOM[f] === null ? null : typeof EMPTY_CUSTOM[f] === 'object' ? {} : EMPTY_CUSTOM[f];
        return next;
      }),
    clear: () => setCustom({ ...EMPTY_CUSTOM }),
  };
  return api;
}
