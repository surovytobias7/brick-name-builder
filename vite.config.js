import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const HOME_LANG = { 'index.html': 'en', 'es.html': 'es', 'sk.html': 'sk' };

/**
 * Renders the SEO copy into the three generator pages and emits every static
 * page (name pages, gallery, guide, privacy, 404, sitemap) from /site.
 */
function staticSite() {
  let server;
  // In dev, load through Vite so edits to /site and /src/lib show up on refresh.
  const load = async () => (server ? server.ssrLoadModule('/site/pages.js') : import('./site/pages.js'));
  return {
    name: 'brick-static-site',
    configureServer(s) {
      server = s;
      s.middlewares.use(async (req, res, next) => {
        const file = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\//, '');
        if (!file || HOME_LANG[file]) return next();
        try {
          const pages = (await load()).buildStaticPages();
          if (!(file in pages)) return next();
          const type = file.endsWith('.xml') ? 'application/xml' : file.endsWith('.txt') ? 'text/plain' : 'text/html';
          res.setHeader('Content-Type', `${type}; charset=utf-8`);
          res.end(pages[file]);
        } catch (err) {
          next(err);
        }
      });
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const lang = HOME_LANG[path.basename(ctx.filename)] ?? 'en';
        const { homeHead } = await load();
        const { head, seo, skip } = homeHead(lang);
        return html
          .replace('<html lang="en">', `<html lang="${lang}">`)
          .replace('<!--seo-head-->', head)
          .replace('<!--skip-->', skip)
          .replace('<!--seo-body-->', seo);
      },
    },
    async generateBundle() {
      const pages = (await load()).buildStaticPages();
      for (const [fileName, source] of Object.entries(pages)) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), staticSite()],
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: { index: 'index.html', es: 'es.html', sk: 'sk.html' },
    },
  },
});
