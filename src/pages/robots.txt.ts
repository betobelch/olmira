import marca from '../dados/marca.json';
export const GET = () => new Response(marca.site.indexar ? `User-agent: *\nAllow: /\n\nSitemap: ${marca.site.url}/sitemap-index.xml\n` : 'User-agent: *\nDisallow: /\n');
