export const SITE_URL = (process.env.SITE_URL || 'https://surovytobias7.github.io/brick-name-builder/').replace(/\/?$/, '/');
export const BRAND = 'Brick Name Builder';
export const UPDATED = { iso: '2026-12-05', en: '5 December 2026', es: '5 de diciembre de 2026', sk: '5. decembra 2026' };
export const LANGS = ['en', 'es', 'sk'];

/** Popular names per language (A–Z only: the brick alphabet has no diacritics). */
export const NAMES = {
  en: ['Liam', 'Noah', 'Olivia', 'Emma', 'Oliver', 'Ava', 'Sophia', 'James'],
  es: ['Lucas', 'Hugo', 'Martina', 'Sofia', 'Leo', 'Emma', 'Pablo', 'Lucia'],
  sk: ['Jakub', 'Samuel', 'Sofia', 'Ema', 'Adam', 'Nina', 'Michal', 'Viktoria'],
};

export const PATHS = {
  en: { home: './', popular: 'popular-lego-names.html', guide: 'lego-name-guide.html', privacy: 'privacy.html' },
  es: { home: 'es.html', popular: 'nombres-lego-populares.html', guide: 'guia-nombre-lego.html', privacy: 'privacidad.html' },
  sk: { home: 'sk.html', popular: 'popularne-mena-lego.html', guide: 'navod-meno-lego.html', privacy: 'ochrana-sukromia.html' },
};

const NAME_PREFIX = { en: 'name', es: 'nombre', sk: 'meno' };

export function namePath(lang, name, view) {
  return `${NAME_PREFIX[lang]}-${name.toLowerCase()}-lego${view === 'volume' ? '-3d' : ''}.html`;
}

/** Generator deep link with the name and view pre-filled. */
export function generatorLink(lang, name, view) {
  const q = new URLSearchParams();
  if (name) q.set('name', name.toUpperCase());
  if (view) q.set('view', view);
  const qs = q.toString();
  return `${PATHS[lang].home}${qs ? `?${qs}` : ''}`;
}
