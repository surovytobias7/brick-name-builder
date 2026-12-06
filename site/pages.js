// Static page generator: SEO copy for the three app home pages plus every
// standalone page, in English, Spanish and Slovak.
import { SITE_URL, BRAND, UPDATED, LANGS, NAMES, PATHS, namePath, generatorLink } from './config.js';
import { esc, flatShowcase, volumeShowcase } from './render.js';
import { nameStats, sizeTable, pct } from './stats.js';
import en from './copy/en.js';
import es from './copy/es.js';
import sk from './copy/sk.js';
import { STUD_CM, BRICK_CM } from '../src/lib/layout.js';

const COPY = { en, es, sk };
const abs = (p) => SITE_URL + (p === './' ? '' : p);
const fmtSize = (d) => d.replace('x', '×');
const listWith = (c) => (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${c.and} ${items[items.length - 1]}`;
const others = (lang) => LANGS.filter((l) => l !== lang);

/** Links to the same page in the other languages. */
function langLinks(lang, pageKey) {
  return others(lang)
    .map((l) => `<a href="${PATHS[l][pageKey]}" hreflang="${l}" lang="${l}">${COPY[l].native}</a>`)
    .join(' · ');
}

function footer(c) {
  return `<footer class="site-footer"><p><small>${c.disclaimer(BRAND)}</small></p><p><small><a href="${PATHS[c.lang].privacy}">${c.ui.privacy}</a> · © ${BRAND}</small></p></footer>`;
}

const faqHtml = (items) => `<dl>${items.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl>`;
const strip = (s) => s.replace(/<[^>]+>/g, '');
const faqJsonLd = (items) => ({
  '@type': 'FAQPage',
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } })),
});

function head({ c, title, description, path, pageKey }) {
  const alternates = pageKey
    ? LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(PATHS[l][pageKey])}">`).join('') +
      `<link rel="alternate" hreflang="x-default" href="${abs(PATHS.en[pageKey])}">`
    : '';
  return `<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(strip(description))}"><meta name="robots" content="index, follow"><meta name="theme-color" content="#17142c"><link rel="canonical" href="${abs(path)}">${alternates}<link rel="icon" type="image/svg+xml" href="favicon.svg"><meta property="og:type" content="website"><meta property="og:locale" content="${c.ogLocale}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(strip(description))}"><meta property="og:url" content="${abs(path)}"><meta property="og:site_name" content="${BRAND}"><meta name="twitter:card" content="summary">`;
}

function standalone({ c, title, description, path, pageKey, body, wide = false, jsonLd }) {
  return `<!doctype html><html lang="${c.lang}"><head>${head({ c, title, description, path, pageKey })}<link rel="stylesheet" href="seo.css">${
    jsonLd ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...jsonLd })}</script>` : ''
  }</head><body><a class="skip-link" href="#content">${c.ui.skip}</a><article id="content" class="site-seo${wide ? ' site-seo--wide' : ''}">${body}</article></body></html>`;
}

const back = (c) => `<p><a href="${PATHS[c.lang].home}">← ${c.ui.back}</a></p>`;
const updated = (c) => `<p class="seo-updated"><small>${c.ui.updated} <time datetime="${UPDATED.iso}">${UPDATED[c.lang]}</time></small></p>`;
const nav = (c, links) => `<nav class="seo-nav" aria-label="${c.ui.related}">${links.join(' · ')}</nav>`;

/* ---------------- Home pages (index.html / es.html / sk.html) ---------------- */

export function homeSeo(lang) {
  const c = COPY[lang];
  const P = PATHS[lang];
  const sample = NAMES[lang][0];
  const sizeRows = sizeTable()
    .map(
      (s) =>
        `<tr><th scope="row">${s.size}</th><td>${c.units(s.flatStuds, 'stud')} (${c.decimal(s.flatStuds * STUD_CM)} cm)</td><td>${c.units(s.volStuds, 'stud')} (${c.decimal(
          s.volStuds * STUD_CM,
        )} cm)</td><td>${c.units(s.layers, 'layer')} (${c.decimal(s.layers * BRICK_CM)} cm)</td></tr>`,
    )
    .join('');
  const nameLinks = `<ul class="seo-name-links">${NAMES[lang]
    .slice(0, 6)
    .map((n) => `<li><a href="${namePath(lang, n, 'flat')}">${n}</a></li>`)
    .join('')}</ul>`;
  const home = c.home({
    BRAND,
    P,
    sizeRows,
    sample,
    flatTotal: nameStats(sample, 'flat').total,
    volTotal: nameStats(sample, 'volume').total,
    nameLinks,
    langLinks: langLinks(lang, 'home'),
  });
  return {
    ...home,
    html: home.sections.replace('FAQ_PLACEHOLDER', faqHtml(home.faq)) + nav(c, [...home.nav, langLinks(lang, 'home')]) + footer(c),
  };
}

/** Head tags and SEO body for one of the generator pages. */
export function homeHead(lang) {
  const c = COPY[lang];
  const seo = homeSeo(lang);
  const path = PATHS[lang].home;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: BRAND,
        url: abs(path),
        description: seo.description,
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        inLanguage: LANGS,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      faqJsonLd(seo.faq),
    ],
  };
  return {
    head: `${head({ c, title: seo.title, description: seo.description, path, pageKey: 'home' })}<link rel="stylesheet" href="seo.css"><script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    seo: seo.html,
    skip: c.ui.skipGen,
  };
}

/* ---------------- Name pages ---------------- */

function namePage(lang, name, view) {
  const c = COPY[lang];
  const vol = view === 'volume';
  const other = vol ? 'flat' : 'volume';
  const st = nameStats(name, view);
  const ot = nameStats(name, other);
  const sizes = ['s', 'm', 'l'].map((s) => ({ s, ...nameStats(name, view, s) }));
  // The copy only talks about sizes that fit; the table marks the others with a dash.
  const t = c.name({ name, vol, st, ot, sizes: sizes.filter((x) => x.fits), list: listWith(c), fmtSize, pct });
  const showcase = vol ? volumeShowcase(st.model, name.toUpperCase()) : flatShowcase(st.model, name.toUpperCase());
  const more = NAMES[lang].filter((n) => n !== name).slice(0, 4);

  const body = `<header>${back(c)}<h1>${esc(t.title)}</h1>${updated(c)}<p>${t.intro}</p></header>
<section class="seo-lego-section" aria-label="${esc(t.title)}">${showcase}</section>
<section class="seo-section" aria-labelledby="about"><h2 id="about">${t.h1}</h2><p>${t.p1}</p></section>
<section class="seo-section" aria-labelledby="count"><h2 id="count">${t.h2}</h2><p>${t.p2}</p><table class="seo-table"><caption>${t.bySize}</caption><thead><tr>${t.sizeCols.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${st.bySize
    .map(([d, n]) => `<tr><td>${fmtSize(d)}</td><td>${n}</td></tr>`)
    .join('')}</tbody></table></section>
<section class="seo-section" aria-labelledby="letters"><h2 id="letters">${t.h3}</h2><p>${t.p3}</p><table class="seo-table seo-table--letters"><caption>${t.perLetter}</caption><thead><tr>${st.perLetter
    .map((l) => `<th scope="col">${l.char}</th>`)
    .join('')}</tr></thead><tbody><tr>${st.perLetter.map((l) => `<td>${l.count}</td>`).join('')}</tr></tbody></table></section>
<section class="seo-section" aria-labelledby="sizes"><h2 id="sizes">${t.h4}</h2><p>${t.p4}</p><table class="seo-table"><caption>${t.sizeCap}</caption><thead><tr>${t.cols
    .map((x) => `<th scope="col">${x}</th>`)
    .join('')}</tr></thead><tbody>${sizes
    .map((x) => `<tr><th scope="row">${x.s.toUpperCase()}</th>${x.fits ? `<td>${x.total}</td><td>${c.decimal(x.widthCm)} cm</td><td>${x.plate}</td>` : '<td>—</td><td>—</td><td>—</td>'}</tr>`)
    .join('')}</tbody></table></section>
<section class="seo-section" aria-labelledby="steps"><h2 id="steps">${t.h5}</h2><ol>${t.steps.map((s) => `<li>${s}</li>`).join('')}</ol></section>
<section class="seo-section seo-view-switch" aria-labelledby="other"><h2 id="other">${t.otherH}</h2><p>${t.otherP}</p><p><a class="seo-view-switch__link" href="${namePath(lang, name, other)}">${t.otherCta}</a></p></section>
<section class="seo-section" aria-labelledby="more"><h2 id="more">${t.moreH}</h2><ul class="seo-name-links">${more.map((n) => `<li><a href="${namePath(lang, n, view)}">${n}</a></li>`).join('')}</ul></section>
<p class="seo-cta"><a class="coming-soon-button" href="${generatorLink(lang, name, view)}">${t.cta}</a></p>
${nav(c, [`<a href="${PATHS[lang].popular}">${t.nav[0]}</a>`, `<a href="${PATHS[lang].guide}">${t.nav[1]}</a>`, langLinks(lang, 'popular')])}${footer(c)}`;

  return standalone({ c, title: `${t.title} — ${BRAND}`, description: t.desc, path: namePath(lang, name, view), body, wide: true });
}

/* ---------------- Popular names gallery ---------------- */

function popularPage(lang) {
  const c = COPY[lang];
  const P = PATHS[lang];
  const names = NAMES[lang];
  const rows = names.map((n) => ({ n, f: nameStats(n, 'flat').total, v: nameStats(n, 'volume').total }));
  const ratios = rows.map((r) => pct(r.v - r.f, r.f));
  // Slovak typography puts a space before the percent sign.
  const range = `${Math.min(...ratios)}–${Math.max(...ratios)}${lang === 'sk' ? ' %' : '%'}`;
  const T = c.popular({ names, range, P, list: listWith(c) });
  const card = (n, view) =>
    `<li class="seo-name-card"><a href="${namePath(lang, n, view)}"><span class="seo-name-card__initial" aria-hidden="true">${n[0]}</span><span class="seo-name-card__label">${n}</span><span class="seo-name-card__view">${view === 'volume' ? '3D' : T.flatBadge}</span></a></li>`;

  const body = `<header>${back(c)}<h1>${T.title}</h1>${updated(c)}<p>${T.intro}</p><p>${T.intro2}</p></header>
<section class="seo-section" aria-labelledby="flat"><h2 id="flat">${T.flatH}</h2><p>${T.flatP}</p><ul class="seo-name-grid">${names.map((n) => card(n, 'flat')).join('')}</ul></section>
<section class="seo-section" aria-labelledby="vol"><h2 id="vol">${T.volH}</h2><p>${T.volP}</p><ul class="seo-name-grid">${names.map((n) => card(n, 'volume')).join('')}</ul></section>
<section class="seo-section" aria-labelledby="cmp"><h2 id="cmp">${T.cmpH}</h2><p>${T.cmpP}</p><table class="seo-table"><caption>${T.cmpCap}</caption><thead><tr>${T.cols
    .map((x) => `<th scope="col">${x}</th>`)
    .join('')}</tr></thead><tbody>${T.cmpRows.map(([a, b, d]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${d}</td></tr>`).join('')}</tbody></table><table class="seo-table"><caption>${T.perH}</caption><thead><tr>${T.perCols
    .map((x) => `<th scope="col">${x}</th>`)
    .join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r.n}</th><td>${r.f}</td><td>${r.v}</td></tr>`).join('')}</tbody></table></section>
<section class="seo-section" aria-labelledby="use"><h2 id="use">${T.useH}</h2><ol>${T.use.map((u) => `<li>${u}</li>`).join('')}</ol><p>${T.start}</p></section>
<section class="seo-section" aria-labelledby="faq"><h2 id="faq">${c.ui.faqH}</h2>${faqHtml(T.faq)}</section>
${nav(c, [`<a href="${P.guide}">${T.nav[0]}</a>`, `<a href="${P.home}">${T.nav[1]}</a>`, langLinks(lang, 'popular')])}${footer(c)}`;

  return standalone({ c, title: `${T.title} — ${BRAND}`, description: T.intro, path: P.popular, pageKey: 'popular', body, wide: true, jsonLd: faqJsonLd(T.faq) });
}

/* ---------------- Guide ---------------- */

function guidePage(lang) {
  const c = COPY[lang];
  const P = PATHS[lang];
  const sample = NAMES[lang][0];
  const f = nameStats(sample, 'flat');
  const v = nameStats(sample, 'volume');
  const g = c.guide({ sample, f, v, topShare: pct(f.bySize[0][1], f.total), topSize: fmtSize(f.bySize[0][0]), P });
  const body = `<header>${back(c)}<h1>${g.title}</h1>${updated(c)}${g.intro}</header>${g.sections
    .map(([h, html], i) => `<section class="seo-section" aria-labelledby="step-${i + 1}"><h2 id="step-${i + 1}">${h}</h2>${html}</section>`)
    .join('')}<p class="seo-cta"><a class="coming-soon-button" href="${P.home}">${g.cta}</a></p>${nav(c, [`<a href="${P.popular}">${g.nav[0]}</a>`, langLinks(lang, 'guide')])}${footer(c)}`;
  return standalone({ c, title: `${g.title} — ${BRAND}`, description: g.description, path: P.guide, pageKey: 'guide', body });
}

/* ---------------- Privacy + 404 ---------------- */

function privacyPage(lang) {
  const c = COPY[lang];
  const P = PATHS[lang];
  const p = c.privacy({ BRAND });
  const body = `<header>${back(c)}<h1>${p.title}</h1><p><small>${p.lastUpdated}: ${UPDATED[lang]}</small></p></header>${p.sections
    .map(([h, html]) => `<section class="seo-section"><h2>${h}</h2>${html}</section>`)
    .join('')}${nav(c, [`<a href="${P.home}">${p.nav[0]}</a>`, langLinks(lang, 'privacy')])}${footer(c)}`;
  return standalone({ c, title: `${p.title} — ${BRAND}`, description: p.title, path: P.privacy, pageKey: 'privacy', body });
}

function notFoundPage() {
  const st = nameStats('Oops', 'flat', 's');
  const body = `<div class="coming-soon-page"><header><p><a href="./">← Back to generator</a></p><span class="coming-soon-badge">404</span><h1>This page fell off the baseplate</h1></header><section class="seo-lego-section">${flatShowcase(
    st.model,
    '',
  )}</section><p class="coming-soon-lead">The page you were looking for doesn't exist or has moved. Build a name instead, or browse the examples.</p><p class="coming-soon-cta"><a class="coming-soon-button" href="./">Open the generator</a></p><nav class="seo-nav" aria-label="Related pages"><a href="${PATHS.en.popular}">Popular names</a> · <a href="${PATHS.en.guide}">Build guide</a> · <a href="es.html" hreflang="es">Español</a> · <a href="sk.html" hreflang="sk">Slovensky</a></nav></div>`;
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found — ${BRAND}</title><meta name="robots" content="noindex"><base href="${SITE_URL}"><link rel="icon" type="image/svg+xml" href="favicon.svg"><link rel="stylesheet" href="seo.css"></head><body><article id="content" class="site-seo">${body}</article></body></html>`;
}

/** Every standalone page: { fileName: contents }. */
export function buildStaticPages() {
  const pages = {};
  for (const lang of LANGS) {
    pages[PATHS[lang].popular] = popularPage(lang);
    pages[PATHS[lang].guide] = guidePage(lang);
    pages[PATHS[lang].privacy] = privacyPage(lang);
    for (const name of NAMES[lang]) for (const view of ['flat', 'volume']) pages[namePath(lang, name, view)] = namePage(lang, name, view);
  }
  pages['404.html'] = notFoundPage();
  const urls = ['', 'es.html', 'sk.html', ...Object.keys(pages).filter((p) => p !== '404.html')];
  pages['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE_URL}${u}</loc><lastmod>${UPDATED.iso}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  pages['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`;
  return pages;
}
