// Camada de dados da loja. As páginas só conhecem a interface FonteCatalogo.
// Para ligar a uma plataforma real (Shopify, Nuvemshop, WooCommerce), escreva outra fonte
// com os mesmos métodos e troque a última linha.
import produtosLocais from '../dados/produtos.json' with { type: 'json' };

export interface Ingrediente { nome: string; papel: string; dose?: string }
export interface Produto {
  slug: string; nome: string; tipo: string; hora: string; momento: string; volume: string;
  /** Preços em centavos, para não haver erro de arredondamento. */
  preco: number; precoAnterior?: number;
  categoria: string; pele: string[]; lancamento: string;
  resumo: string; descricao: string; uso: string[]; ingredientes: Ingrediente[]; combina: string[];
  alt: { frasco: string; cena: string; textura: string };
}
export interface FonteCatalogo { listar(): Promise<Produto[]>; buscar(slug: string): Promise<Produto> }

const fonteLocal: FonteCatalogo = {
  async listar() { return produtosLocais as Produto[]; },
  async buscar(slug) {
    const p = (produtosLocais as Produto[]).find((x) => x.slug === slug);
    if (!p) throw new Error(`Produto não encontrado: ${slug}`);
    return p;
  },
};
export const catalogo: FonteCatalogo = fonteLocal;
