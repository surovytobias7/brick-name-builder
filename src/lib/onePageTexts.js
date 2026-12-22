// Texts of the one-page plans (sheetPdf.js): the user's booklet texts that have a place
// on a single page. Plain functions, no browser needed.
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * `base` (the plan's own texts) with the user's title, subtitle, dedication, captions and
 * step notes ({ [stepNo]: text }) put in; empty ones keep the defaults.
 */
export function onePageTexts(model, base, custom) {
  const c = custom ?? {};
  const stepNotes = {};
  for (const [n, note] of Object.entries(c.stepNotes ?? {})) if (str(note)) stepNotes[n] = str(note);
  return {
    ...base,
    title: str(c.coverTitle) || model.label,
    subtitle: str(c.coverSubtitle),
    dedication: str(c.dedication),
    partsTitle: str(c.partsTitle) || base.partsTitle,
    done: str(c.finalCaption) || base.done,
    stepNotes,
  };
}

/**
 * Break a text into lines no wider than `maxW`, as told by `measure(text)`. Line breaks in
 * the text stay; a word too long for a line of its own is split.
 */
export function wrapLines(text, maxW, measure) {
  const lines = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const joined = line ? `${line} ${word}` : word;
      if (measure(joined) <= maxW) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const ch of word) {
        if (line && measure(line + ch) > maxW) {
          lines.push(line);
          line = '';
        }
        line += ch;
      }
    }
    lines.push(line);
  }
  return lines;
}
