// Estado guardado no navegador. Se o localStorage falhar (modo privado, cota), a loja segue em memória.
import { sanear, type Item } from '../lib/sacola';
export interface Mini { slug: string; nome: string; tipo: string; volume: string; preco: number; img: string }
export const produtos: Mini[] = JSON.parse(document.getElementById('catalogo')!.textContent!);
const conhecidos = produtos.map((p) => p.slug);
export interface Entrega { cep: string; opcao: 'economico' | 'expresso' }

const memoria: Record<string, unknown> = {};
function ler(chave: string): unknown { try { const v = localStorage.getItem(`olmira:${chave}`); return v ? JSON.parse(v) : memoria[chave]; } catch { return memoria[chave]; } }
function gravar(chave: string, valor: unknown) {
  memoria[chave] = valor;
  try { localStorage.setItem(`olmira:${chave}`, JSON.stringify(valor)); } catch { /* segue em memória */ }
  avisar();
}
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());
/** Chama agora e a cada mudança, inclusive as feitas em outra aba. */
export function aoMudar(f: () => void) { ouvintes.add(f); f(); }
addEventListener('storage', (e) => { if (e.key === null || e.key.startsWith('olmira:')) avisar(); });
addEventListener('pageshow', (e) => { if (e.persisted) avisar(); });

export const estado = {
  get sacola(): Item[] { return sanear(ler('sacola'), conhecidos); }, set sacola(v) { gravar('sacola', v); },
  get favoritos(): string[] { const f = ler('favoritos'); return Array.isArray(f) ? conhecidos.filter((s) => f.includes(s)) : []; }, set favoritos(v) { gravar('favoritos', v); },
  get cupom(): string | null { const c = ler('cupom'); return typeof c === 'string' ? c : null; }, set cupom(v) { gravar('cupom', v); },
  get entrega(): Entrega | null { const e = ler('entrega') as Entrega | null; return e && typeof e.cep === 'string' ? { cep: e.cep, opcao: e.opcao === 'expresso' ? 'expresso' : 'economico' } : null; }, set entrega(v) { gravar('entrega', v); },
};
