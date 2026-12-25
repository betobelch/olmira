// Vai em todas as páginas: diálogos, busca, favoritos, sacola e entrada das seções.
import { adicionar, alterar, buscarCupom, calcularFrete, MAXIMO, quantidade, remover } from '../lib/sacola';
import { reais } from '../lib/dinheiro';
import { aoMudar, estado, produtos } from './estado';
import { mascaraCep, pintarFrete, pintarTotais } from './resumo';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const dialogo = (id: string) => document.getElementById(id) as HTMLDialogElement;

// diálogos
document.addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement, abre = alvo.closest<HTMLElement>('[data-abre]');
  if (abre) dialogo(abre.dataset.abre!).showModal();
  else if (alvo.closest('[data-fecha]')) alvo.closest('dialog')!.close();
  else if (alvo instanceof HTMLDialogElement) { const c = alvo.getBoundingClientRect(); if (e.clientX < c.left || e.clientX > c.right || e.clientY < c.top || e.clientY > c.bottom) alvo.close(); }
});

// busca
const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
$<HTMLInputElement>('#termo').addEventListener('input', (e) => {
  const partes = simples((e.target as HTMLInputElement).value).split(/\s+/).filter(Boolean); let n = 0;
  document.querySelectorAll<HTMLElement>('#achados li').forEach((li) => { const t = simples(li.dataset.texto!); li.hidden = !partes.every((p) => t.includes(p)); if (!li.hidden) n++; });
  $('#sem-achado').hidden = n > 0; $('#total-achado').textContent = `${n} ${n === 1 ? 'resultado' : 'resultados'}`;
});

// favoritos
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-favorito]'); if (!b) return;
  const s = b.dataset.favorito!, f = estado.favoritos; estado.favoritos = f.includes(s) ? f.filter((x) => x !== s) : [...f, s];
});
aoMudar(() => {
  const f = estado.favoritos;
  document.querySelectorAll('[data-favorito]').forEach((b) => b.setAttribute('aria-pressed', String(f.includes((b as HTMLElement).dataset.favorito!))));
  const c = $('[data-conta-favoritos]'); c.hidden = !f.length; c.textContent = String(f.length); c.parentElement!.setAttribute('aria-label', f.length ? `Favoritos, ${f.length}` : 'Favoritos');
});

// sacola
const painel = dialogo('sacola'), lista = $('[data-itens]', painel), modelo = $<HTMLTemplateElement>('#item-sacola'), aviso = $('[data-aviso-sacola]', painel);
document.addEventListener('submit', (e) => {
  const f = e.target as HTMLFormElement; if (!f.dataset.adicionar) return; e.preventDefault();
  const n = Number(new FormData(f).get('qtd') ?? 1), p = produtos.find((x) => x.slug === f.dataset.adicionar)!;
  estado.sacola = adicionar(estado.sacola, p.slug, n); painel.showModal(); aviso.textContent = `${p.nome} foi para a sacola.`;
});
function linha(slug: string) {
  const p = produtos.find((x) => x.slug === slug)!, li = (modelo.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLLIElement;
  li.dataset.slug = slug; $<HTMLImageElement>('img', li).src = p.img;
  const a = $<HTMLAnchorElement>('.nome', li); a.textContent = p.nome; a.href = `/produto/${slug}/`; $('.detalhe', li).textContent = `${p.tipo}, ${p.volume}`;
  const mudar = (d: number) => { estado.sacola = alterar(estado.sacola, slug, estado.sacola.find((i) => i.slug === slug)!.qtd + d); aviso.textContent = `${p.nome}: ${estado.sacola.find((i) => i.slug === slug)!.qtd}`; };
  const menos = $('.menos', li), mais = $('.mais', li), tirar = $('.tirar', li);
  menos.setAttribute('aria-label', `Diminuir ${p.nome}`); mais.setAttribute('aria-label', `Aumentar ${p.nome}`); tirar.setAttribute('aria-label', `Remover ${p.nome}`);
  menos.addEventListener('click', () => mudar(-1)); mais.addEventListener('click', () => mudar(1));
  tirar.addEventListener('click', () => { estado.sacola = remover(estado.sacola, slug); aviso.textContent = `${p.nome} saiu da sacola.`; $('.topo [data-fecha]', painel).focus(); });
  return li;
}
aoMudar(() => {
  const itens = estado.sacola, n = quantidade(itens), c = $('[data-conta-sacola]');
  c.hidden = !n; c.textContent = String(n); c.parentElement!.setAttribute('aria-label', n ? `Sacola, ${n} ${n === 1 ? 'item' : 'itens'}` : 'Sacola');
  $('[data-vazia]', painel).hidden = n > 0; $('[data-cheia]', painel).hidden = !n;
  // atualiza as linhas no lugar, para o foco do teclado não se perder
  lista.querySelectorAll<HTMLElement>('li').forEach((li) => { if (!itens.some((i) => i.slug === li.dataset.slug)) li.remove(); });
  for (const i of itens) {
    let li = lista.querySelector<HTMLLIElement>(`[data-slug="${i.slug}"]`); if (!li) { li = linha(i.slug); lista.append(li); }
    $('.n', li).textContent = String(i.qtd); $('.valor', li).textContent = reais(produtos.find((p) => p.slug === i.slug)!.preco * i.qtd);
    $<HTMLButtonElement>('.menos', li).disabled = i.qtd <= 1; $<HTMLButtonElement>('.mais', li).disabled = i.qtd >= MAXIMO;
  }
  pintarFrete($<HTMLFieldSetElement>('[data-opcoes]', painel), 'frete-sacola'); pintarTotais(painel);
});
const cep = $<HTMLInputElement>('#cep'), cupom = $<HTMLInputElement>('#cupom'), dica = $('#dica-cupom');
mascaraCep(cep); cep.value = estado.entrega?.cep ?? ''; cupom.value = estado.cupom ?? '';
if (estado.cupom && buscarCupom(estado.cupom)) dica.textContent = `Aplicado: ${buscarCupom(estado.cupom)!.texto}.`;
$('[data-frete]', painel).addEventListener('submit', (e) => {
  e.preventDefault(); const ok = calcularFrete(cep.value, 0); $('#falta-cep').textContent = ok ? '' : 'Digite um CEP com 8 números.'; cep.setAttribute('aria-invalid', String(!ok));
  estado.entrega = ok ? { cep: cep.value, opcao: estado.entrega?.opcao ?? 'economico' } : null;
});
$('[data-cupom]', painel).addEventListener('submit', (e) => {
  e.preventDefault(); const c = buscarCupom(cupom.value); estado.cupom = c?.codigo ?? null;
  dica.textContent = c ? `Aplicado: ${c.texto}.` : cupom.value.trim() ? 'Esse cupom não existe.' : 'Cupom retirado.';
});

// seções entram com opacidade e posição
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const ver = new IntersectionObserver((l) => l.forEach((i) => { if (i.isIntersecting) { i.target.classList.add('surge'); i.target.classList.remove('espera'); ver.unobserve(i.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('[data-surge]').forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('espera'); ver.observe(el); } });
}
