import path from 'node:path';
import type { Plugin } from 'vite';
import { PAGES, renderPage, renderSitemap } from './pages';

export const sitePages = (root: string): Plugin => {
  const files = new Map(PAGES.map((page) => [path.join(root, page.path, 'index.html'), page]));

  return {
    name: 'site-pages',
    enforce: 'pre',
    config: () => ({
      build: {
        rolldownOptions: { input: [path.join(root, 'index.html'), ...files.keys()] },
      },
    }),
    resolveId: (id) => (files.has(id) ? id : null),
    load: (id) => {
      const page = files.get(id);
      return page ? renderPage(page) : null;
    },
    configureServer: (server) => {
      server.middlewares.use((request, response, next) => {
        const url = request.url?.split('?')[0] ?? '';
        const page = files.get(path.join(root, url, 'index.html'));
        if (!page) return next();
        void server.transformIndexHtml(url, renderPage(page)).then((html) => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(html);
        }, next);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap() });
    },
  };
};
