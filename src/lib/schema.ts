import type { Produto } from './catalogo';
import marca from '../dados/marca.json';
const u = (p: string) => new URL(p, marca.site.url).href;
export const organizacao = () => ({ '@type': 'Organization', '@id': u('/#marca'), name: marca.nome, url: u('/'), description: marca.aviso });
export const produtoSchema = (p: Produto, imagens: string[]) => ({
  '@type': 'Product', name: `${p.tipo} ${p.nome}`, sku: `DEMO-${p.slug}`, category: p.categoria, size: p.volume, image: imagens.map(u),
  description: `${p.resumo}${marca.demonstrativo ? ' Produto fictício de uma loja demonstrativa: não está à venda.' : ''}`, brand: { '@type': 'Brand', name: marca.nome },
  offers: { '@type': 'Offer', url: u(`/produto/${p.slug}/`), priceCurrency: 'BRL', price: (p.preco / 100).toFixed(2), availability: marca.demonstrativo ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' },
});
export const trilha = (itens: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: itens.map(([name, h], i) => ({ '@type': 'ListItem', position: i + 1, name, item: u(h) })) });
