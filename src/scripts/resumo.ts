import { calcularFrete, totais } from '../lib/sacola';
import { reais } from '../lib/dinheiro';
import { estado, produtos } from './estado';

export function contas() {
  const itens = estado.sacola, e = estado.entrega, sub = totais(itens, produtos).subtotal;
  const frete = e ? calcularFrete(e.cep, sub) : null, opcao = frete?.opcoes.find((o) => o.id === e!.opcao) ?? null;
  return { itens, frete, opcao, t: totais(itens, produtos, estado.cupom, opcao?.valor ?? 0) };
}
/** Preenche a lista de totais (sacola e checkout usam a mesma marcação). */
export function pintarTotais(raiz: ParentNode) {
  const { t, opcao } = contas(), em = (s: string, v: string) => { raiz.querySelector(s)!.textContent = v; };
  em('[data-subtotal]', reais(t.subtotal)); em('[data-desconto]', `− ${reais(t.desconto)}`); em('[data-total]', reais(t.total));
  raiz.querySelector<HTMLElement>('[data-linha-desconto]')!.hidden = !t.desconto;
  em('[data-valor-frete]', opcao ? (opcao.valor ? reais(opcao.valor) : 'Grátis') : 'Informe o CEP');
}
export function pintarFrete(campo: HTMLFieldSetElement, nomeGrupo: string) {
  const { frete, opcao } = contas(); campo.hidden = !frete; if (!frete) return;
  campo.querySelector('[data-regiao]')!.textContent = `Entrega em ${frete.regiao}`;
  campo.querySelectorAll('label').forEach((l) => l.remove());
  for (const o of frete.opcoes) {
    const l = document.createElement('label'); l.className = 'opcao-frete';
    const r = Object.assign(document.createElement('input'), { type: 'radio', name: nomeGrupo, value: o.id, checked: o.id === opcao?.id });
    const a = document.createElement('span'), b = document.createElement('span');
    a.textContent = `${o.nome}, ${o.dias} ${o.dias === 1 ? 'dia útil' : 'dias úteis'}`; b.textContent = o.valor ? reais(o.valor) : 'Grátis';
    r.addEventListener('change', () => { estado.entrega = { cep: estado.entrega!.cep, opcao: o.id }; campo.querySelector<HTMLInputElement>(`[value="${o.id}"]`)?.focus(); });
    l.append(r, a, b); campo.append(l);
  }
}
export const mascaraCep = (c: HTMLInputElement) => c.addEventListener('input', () => { const n = c.value.replace(/\D/g, '').slice(0, 8); c.value = n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n; });
