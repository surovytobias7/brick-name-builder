# Brick Name Builder

Type a name and see it built from brick-style pieces, either as a **flat plate mosaic** on a baseplate or as **3D standing letters** you can spin. Each design comes with a piece inventory and a downloadable **building-instructions booklet (PDF)** in the style of a classic brick-set manual.

Available in **English, Spanish and Slovak** (`/`, `/es.html`, `/sk.html`).

> A from-scratch recreation of the look and features of [brickmyname.com](https://brickmyname.com/). The code, letter font, page copy and artwork are all original. LEGO® is a trademark of LEGO Juris A/S; this project is not associated with The LEGO Group.

## Features

- **Generator** (React): name input (A–Z, max 20 chars), 2D/3D view toggle, baseplate choice (16×16, 16×32, 32×32, 48×48 or a custom size from 8 to 96 studs) and letter size Auto/S/M/L. The name always stands in **one row on one baseplate**: centred when short, spread from edge to edge when long. In 3D only the bottom layer (the bricks on the baseplate) has to fit, so the tops of the first and last letters may overhang the edges, like the bar of a T. Auto picks the largest letters that fit; if nothing fits, the app says how many studs the name needs and asks for another name or baseplate, offering a smaller size or a bigger standard baseplate. Settings sync to the URL (`?name=LIAM&view=volume&size=l&plate=16x48`).
- **Flat mosaic**: CSS-rendered plates with studs on a stud-grid baseplate. Long names spread over several baseplates.
- **3D view** (three.js, lazy-loaded): instanced bricks and studs, soft shadows, drag to spin, scroll to zoom.
- **Buildable 3D letters**: a bold standing alphabet (7 layers, 2-stud strokes; M and W 9 wide) designed so that every brick rests on or hangs from another one. Bricks are split so each one covers a supported stud and joints never line up with the layer below; uses 2x1 up to 2x10 bricks. A stability checker (src/lib/stability.js) and a test verify that no letter at any size has a floating brick.
- **Brick colours**, two ways: **Design** picks a style (classic, random with a shuffle button, stripes from top to bottom, one colour per letter) and the colours to use from 16 brick colours (kept in the URL: `?colors=random&palette=red-blue&seed=42`). **My bricks** lists every piece size the name needs; you enter how many of each colour you own and the name is coloured with exactly those bricks, avoiding equal colours side by side. Pieces you don't have yet are shown pale lilac and counted as missing. Your bricks are remembered in localStorage.
- **Piece inventory**: counts per size and colour. Flat mosaics use only 1- and 2-stud plates; 3D letters use 2×N bricks with staggered joints, so no seam repeats on the next layer.
- **Ready-made designs** (Slovak tab "Hotové návrhy"): real builds rebuilt from photos. Seven letter designs from bricks, and a **reindeer** made of special pieces: slopes, curved slopes, wedge plates, log bricks, a bracket that holds the face sideways, round tiles and stars (`src/designs/parts.js` describes their shapes; `src/designs/reindeer.js` lists the pieces and steps; tests check the piece counts, that nothing overlaps and that every step holds together). Decorations (bouquets, sunflowers, the dial) are put together from their loose pieces in small steps of their own (`src/lib/decoParts.js`).
- **One-sheet plans** for the ready-made designs: every step on one A4 page, or an A4 sheet that folds zigzag into a small booklet, no cutting. Also offered in the booklet editor; both use the texts that fit on one page (title, subtitle, dedication, step notes, captions, back-page text).
- **Instruction booklet PDF** (jsPDF + canvas, lazy-loaded): cover render, numbered steps with parts callouts and bag numbers per baseplate, arrows with stud counts that show where the first bricks go, the finished model, and a parts inventory by size and colour. Slovak PDFs embed DejaVu Sans for diacritics.
- **Booklet editor** (lazy-loaded, pdf.js preview): a full-screen editor shows every page of the PDF as it will print, with the texts of the selected page beside it: cover title/subtitle/dedication, an optional extra page with your own text, the tips (edit, add, remove), a note on any step, and the captions of the finished-model, parts and back pages. Empty fields use the defaults; texts are remembered in localStorage. The preview uses low-resolution renders and reuses cached brick images, so text edits update in about a second; the download is rebuilt at print quality.
- **Static SEO pages**, generated at build time from the same layout engine: 3 home pages, 48 name pages (8 names × flat/3D × 3 languages; 3D shown as an isometric SVG), popular-name galleries, building guides, privacy pages, 404, `sitemap.xml`, `robots.txt`.
- Responsive from 360 px phones to desktop; respects `prefers-reduced-motion`.

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # layout engine + page generation tests
npm run build     # static site in dist/
npm run preview   # serve dist/
```

`SITE_URL` (env) sets the absolute URL used for canonical links and the sitemap. It defaults to the GitHub Pages URL.

## Project structure

```
index.html, es.html, sk.html   generator pages (SEO copy injected at build)
src/
  lib/font.js                  original 5×5 brick alphabet
  lib/layout.js                layout engine: plates, bricks, packing, inventory
  lib/volumeScene.js           three.js 3D view
  lib/isoRender.js             canvas isometric renderer used by the PDF
  lib/instructionsPdf.js       instruction booklet builder
  i18n/                        UI strings (en/es/sk) + language detection
  components/                  React UI
site/
  pages.js                     static page generator (Vite plugin input)
  copy/{en,es,sk}.js           page copy per language
  render.js                    static flat-mosaic markup + isometric SVG
public/seo.css                 content-page styles
vite.config.js                 multi-page build + static page plugin
```

## Deployment

`.github/workflows/deploy.yml` tests, builds and publishes `dist/` to GitHub Pages on every push to `main`.

## Differences from the reference site

- **Branding & design**: own name, logo and visual identity: dark ink + violet palette, Fredoka/Nunito fonts (self-hosted, SIL OFL, see `public/fonts`), a two-column "studio" layout with segmented controls, summary chips and a tile-based piece list. Only the features follow the reference.
- **Letter shapes**: the brick alphabet is an original design, so piece counts differ from the reference's.
- **3D letters**: one row on a single baseplate, with letter tops allowed to overhang the edges; 5×7, 7×7 and 14×14 (studs × layers) at S, M and L. The reference spreads long names over several baseplates instead.
- **No analytics, no shop links**: the reference's Amazon affiliate button is left out; the build box only offers the PDF instructions.
- **Not verifiable**: the reference's exact PDF and back-end behaviour could not be inspected. The booklet is an independent implementation.
