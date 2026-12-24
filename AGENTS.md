# Brick Name Builder

Static web app (React, Vite, three.js, jsPDF): type a name, get a brick design, a piece list and a PDF building booklet. The features are described in [README.md](README.md).

Read before changing behaviour or looks: [docs/PRODUCT.md](docs/PRODUCT.md), [docs/DESIGN.md](docs/DESIGN.md), [docs/SECURITY.md](docs/SECURITY.md).

## Commands

```bash
npm ci
npm run dev                  # http://localhost:5173
npm test                     # layout, designs, page generation
npm run check:names -- Ada   # report for one name in every size
npm run build                # static site in dist/
npm run preview              # serve dist/
```

## Rules

- Before calling a change done, follow [.claude/skills/verify/SKILL.md](.claude/skills/verify/SKILL.md) and say what you saw.
- Every text exists in English, Spanish and Slovak: `src/i18n/strings.js` for the app, `site/copy/` for the static pages. Change all three. The Designs tab is Slovak only for now (`src/designs/strings.js`).
- The preview, the piece list and the PDF of a name come from the same layout (`src/lib/layout.js`), those of a design from the same model (`src/designs/`). Never let them disagree.
- Merging to `main` deploys to GitHub Pages at once.
