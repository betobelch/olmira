// Regras da sacola, sem tocar na página: fáceis de testar e de reaproveitar.
import loja from '../dados/loja.json' with { type: 'json' };

export interface Item { slug: string; qtd: number }
export interface Preco { slug: string; preco: number }
export interface OpcaoFrete { id: 'economico' | 'expresso'; nome: string; valor: number; dias: number }
export interface Totais { subtotal: number; desconto: number; frete: number; total: number; quantidade: number }

export const MAXIMO = loja.quantidadeMaxima;
const limitar = (n: number) => Math.min(MAXIMO, Math.max(1, Math.trunc(n)));

export const quantidade = (itens: Item[]) => itens.reduce((s, i) => s + i.qtd, 0);
export function adicionar(itens: Item[], slug: string, qtd = 1): Item[] {
  return itens.some((i) => i.slug === slug)
    ? itens.map((i) => (i.slug === slug ? { slug, qtd: limitar(i.qtd + qtd) } : i))
    : [...itens, { slug, qtd: limitar(qtd) }];
}
export const alterar = (itens: Item[], slug: string, qtd: number) => itens.map((i) => (i.slug === slug ? { slug, qtd: limitar(qtd) } : i));
export const remover = (itens: Item[], slug: string) => itens.filter((i) => i.slug !== slug);

/** O que vem do navegador pode ter sido alterado ou ser de uma versão antiga: só passa o que é válido. */
export function sanear(bruto: unknown, conhecidos: string[]): Item[] {
  if (!Array.isArray(bruto)) return [];
  const vistos = new Set<string>();
  return bruto.flatMap((i) => {
    const slug = i?.slug, qtd = Number(i?.qtd);
    if (!conhecidos.includes(slug) || !Number.isFinite(qtd) || qtd < 1 || vistos.has(slug)) return [];
    vistos.add(slug); return [{ slug, qtd: limitar(qtd) }];
  });
}

export const buscarCupom = (codigo: string) => loja.cupons.find((c) => c.codigo === codigo.trim().toUpperCase()) ?? null;

export const limparCep = (cep: string) => cep.replace(/\D/g, '');
/** Frete simulado: valor e prazo fixos por região, pelo primeiro dígito do CEP. */
export function calcularFrete(cep: string, subtotal: number): { regiao: string; opcoes: OpcaoFrete[] } | null {
  const n = limparCep(cep);
  if (n.length !== 8 || n === '00000000') return null;
  const r = loja.frete.regioes.find((x) => x.prefixos.includes(n[0]));
  if (!r) return null;
  const gratis = subtotal >= loja.freteGratisAcimaDe;
  return { regiao: r.nome, opcoes: [
    { id: 'economico', nome: 'Econômico', valor: gratis ? 0 : r.economico[0], dias: r.economico[1] },
    { id: 'expresso', nome: 'Expresso', valor: r.expresso[0], dias: r.expresso[1] },
  ] };
}

export function totais(itens: Item[], precos: Preco[], cupom?: string | null, frete = 0): Totais {
  const subtotal = itens.reduce((s, i) => s + (precos.find((p) => p.slug === i.slug)?.preco ?? 0) * i.qtd, 0);
  const desconto = Math.round(subtotal * ((cupom && buscarCupom(cupom)?.desconto) || 0));
  return { subtotal, desconto, frete, total: subtotal - desconto + frete, quantidade: quantidade(itens) };
}
