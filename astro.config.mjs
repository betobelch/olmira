import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import marca from './src/dados/marca.json' with { type: 'json' };

const foraDoSitemap = ['/referencia/', '/checkout/', '/pedido-confirmado/', '/favoritos/'];
export default defineConfig({
  site: marca.site.url,
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (p) => !foraDoSitemap.some((x) => p.endsWith(x)) })],
  // CSS embutido no HTML: uma requisição a menos antes da primeira pintura.
  build: { inlineStylesheets: 'always' },
  // Nenhum script vai embutido no HTML, para a CSP dispensar 'unsafe-inline'.
  vite: { build: { assetsInlineLimit: 0 } },
});
