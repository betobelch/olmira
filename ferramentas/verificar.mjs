// Verificação no navegador (Edge instalado): console, CSP, largura, acessibilidade (axe) e jornada de compra.
// Uso: npm run build && npm run verificar
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync } from 'node:fs';
import { servir } from './servir.mjs';

const { url, fechar } = await servir();
const nav = await chromium.launch({ channel: 'msedge' });
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const falhas = []; let feitas = 0;
const checar = (ok, msg) => { feitas++; if (!ok) falhas.push(msg); };
const paginas = readdirSync('dist', { recursive: true }).map((p) => p.replaceAll('\\', '/')).filter((p) => p.endsWith('index.html')).map((p) => '/' + p.replace('index.html', ''));
async function aba(largura, opcoes = {}) {
  const ctx = await nav.newContext({ viewport: { width: largura, height: 800 }, reducedMotion: 'reduce', ...opcoes }); ctx.setDefaultTimeout(8000);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) falhas.push(`console ${p.url()}: ${m.text()}`); });
  p.on('pageerror', (e) => falhas.push(`erro ${p.url()}: ${e.message}`));
  p.on('request', (r) => { if (!r.url().startsWith(url) && !r.url().startsWith('data:')) falhas.push(`pedido externo: ${r.url()}`); if (r.method() !== 'GET') falhas.push(`envio de dados: ${r.url()}`); });
  return p;
}
const rodarAxe = async (p, nome) => {
  await p.evaluate(axe);
  const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then((r) => r.violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '')).join(' | ')}`)));
  checar(!v.length, `axe ${nome}: ${v.join('; ')}`);
};

async function varrer(largura) {
  const p = await aba(largura);
  for (const pag of paginas) {
    await p.goto(url + pag);
    const d = await p.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length, titulo: document.title.length, desc: document.querySelector('meta[name=description]').content.length }));
    checar(d.sobra <= 0, `${pag} em ${largura}: passa ${d.sobra}px da largura`); checar(d.h1 === 1, `${pag}: ${d.h1} h1`);
    if (largura === 375) checar(d.desc <= 170 && d.titulo <= 75, `${pag}: título ${d.titulo}, descrição ${d.desc}`);
    if (largura === 375 || largura === 1440) await rodarAxe(p, `${pag} em ${largura}`);
  }
}
async function links() {
  const vistos = new Set(); for (const pag of paginas) for (const [, h] of readFileSync(`dist${pag}index.html`, 'utf8').matchAll(/<a[^>]* href="(\/[^"#?]*)/g)) vistos.add(h);
  for (const h of vistos) checar((await fetch(url + h)).ok, `link quebrado ${h}`);
}
const txt = (p, s) => p.textContent(s).then((t) => t.replace(/\u00a0/g, ' ').trim());

async function compra() {
  const p = await aba(375);
  await p.goto(url + '/produto/aurora/'); await p.click('[aria-label="Aumentar quantidade"]'); await p.click('text=Adicionar à sacola');
  checar(await p.isVisible('#sacola'), 'sacola: não abriu ao adicionar'); await p.waitForTimeout(150); await rodarAxe(p, 'sacola aberta');
  checar(await txt(p, '#sacola [data-subtotal]') === 'R$ 658,00', 'sacola: subtotal de 2 sérums');
  await p.click('[aria-label="Diminuir Aurora"]'); checar(await txt(p, '#sacola [data-subtotal]') === 'R$ 329,00', 'sacola: diminuir');
  await p.fill('#cep', '123'); await p.click('[data-frete] button'); checar((await txt(p, '#falta-cep')).includes('8 números'), 'frete: CEP curto passou');
  await p.fill('#cep', ''); await p.locator('#cep').pressSequentially('90010000'); checar(await p.inputValue('#cep') === '90010-000', 'frete: máscara'); await p.keyboard.press('Enter');
  checar((await txt(p, '#sacola [data-regiao]')).includes('Sul') && await txt(p, '#sacola [data-valor-frete]') === 'R$ 23,90', 'frete: região Sul');
  await p.check('#sacola [value=expresso]'); checar(await txt(p, '#sacola [data-valor-frete]') === 'R$ 42,90', 'frete: expresso');
  await p.fill('#cupom', 'xis'); await p.click('[data-cupom] button'); checar((await txt(p, '#dica-cupom')).includes('não existe'), 'cupom inválido');
  await p.fill('#cupom', 'boasvindas'); await p.click('[data-cupom] button'); checar(await txt(p, '#sacola [data-total]') === 'R$ 339,00', `cupom: total ${await txt(p, '#sacola [data-total]')}`);
  await p.keyboard.press('Escape'); checar(!(await p.isVisible('#sacola')), 'sacola: Escape não fechou');
  await p.goto(url + '/checkout/'); checar(await txt(p, '[data-checkout] [data-total]') === 'R$ 339,00', 'checkout: total diferente da sacola');
  await p.fill('#c-cep', ''); await p.click('text=Concluir demonstração'); checar(await p.evaluate(() => document.activeElement.id === 'c-nome'), 'checkout: foco não foi ao primeiro erro'); await rodarAxe(p, 'checkout com erros');
  await p.check('[value=cartao]'); checar(await p.locator('[data-meio=cartao] input').count() === 0 && await p.locator('[autocomplete^=cc-]').count() === 0, 'checkout: há campo de cartão');
  await p.click('text=Preencher com dados de exemplo'); checar(await txt(p, '[data-checkout] [data-valor-frete]') === 'R$ 29,90', 'checkout: frete não acompanhou o CEP');
  await p.click('text=Concluir demonstração'); await p.waitForURL('**/pedido-confirmado/');
  checar(/^DEMO-\d{5}$/.test(await txt(p, '[data-numero]')) && await txt(p, '[data-resumo] [data-total]') === 'R$ 326,00', `pedido: ${await txt(p, '[data-numero]')} ${await txt(p, '[data-resumo] [data-total]')}`);
  checar(await p.isHidden('[data-conta-sacola]'), 'pedido: sacola não esvaziou');
  checar(await p.evaluate(() => !/Exemplo|Amostras|cliente@/.test(JSON.stringify(localStorage) + JSON.stringify(sessionStorage))), 'pedido: dados pessoais ficaram guardados');
}
async function loja() {
  const p = await aba(1440); await p.goto(url + '/loja/'); const v = () => p.$$eval('[data-grade] > li:not([hidden]) :is(h2) a', (l) => l.map((a) => a.textContent));
  await p.selectOption('[name=ordem]', 'menor'); checar((await v())[0] === 'Orvalho', 'loja: menor preço'); await p.selectOption('[name=ordem]', 'novos'); checar((await v())[0] === 'Zênite', 'loja: lançamentos');
  await p.check('[value=Tratamento]'); await p.selectOption('[name=pele]', 'Sensível'); checar((await v()).join() === 'Véspera,Orvalho', `loja: filtros ${await v()}`);
  await p.reload(); checar((await v()).join() === 'Véspera,Orvalho', 'loja: filtro não ficou no endereço');
  await p.check('[value=Corpo]'); checar(await p.isVisible('[data-nada]'), 'loja: estado vazio'); await p.click('[data-limpar]'); checar((await v()).length === 6, 'loja: limpar');
  await p.click('[data-favorito=alba]'); await p.goto(url + '/favoritos/'); checar((await p.$$eval('[data-guardados] li:not([hidden])', (l) => l.length)) === 1, 'favoritos: não guardou');
  await p.click('[data-abre=busca]'); await p.fill('#termo', 'serum'); checar(await p.locator('#achados li:visible').count() === 1, `busca sem acento: ${await p.locator('#achados li:visible').count()}`); await p.fill('#termo', 'zzz'); checar(await p.isVisible('#sem-achado'), 'busca: vazio');
}
async function produto() {
  const p = await aba(1024); await p.goto(url + '/produto/vespera/');
  await p.focus('#aba-descricao'); await p.keyboard.press('ArrowRight'); checar(await p.isVisible('#uso') && !(await p.isVisible('#descricao')), 'abas: seta do teclado');
  await p.focus('[data-foto="0"] [data-zoom]'); await p.keyboard.press('Enter'); checar(await p.$eval('[data-foto="0"] img', (i) => getComputedStyle(i).transform.includes('2.2')), 'zoom: teclado'); await p.click('[data-mostra="2"]'); checar(await p.isVisible('[data-foto="2"]'), 'galeria: miniatura');
  await p.fill('#qtd', '99'); await p.locator('#qtd').blur(); checar(await p.inputValue('#qtd') === '9', 'quantidade: máximo');
  const ld = JSON.parse(await p.textContent('script[type="application/ld+json"]'))['@graph'][0]; checar(ld['@type'] === 'Product' && ld.offers.price === '389.00' && ld.description.includes('fictício') && !ld.aggregateRating, 'schema do produto');
}
async function resto() {
  const p = await aba(375); await p.goto(url + '/'); await p.click('[data-abre=menu]'); checar(await p.isVisible('#menu nav a >> nth=3'), 'menu: não abriu'); await p.keyboard.press('Escape'); checar(!(await p.isVisible('#menu')), 'menu: Escape');
  await p.goto(url + '/contato/'); await p.click('text=Enviar mensagem'); checar(await p.evaluate(() => document.activeElement.id === 'nome'), 'contato: foco no erro');
  await p.fill('#nome', 'A'); await p.fill('#email', 'a@b.co'); await p.fill('#mensagem', 'Oi'); await p.click('text=Enviar mensagem'); checar(await p.evaluate(() => document.activeElement.name === 'aceite'), 'contato: enviou sem consentimento'); await p.check('[data-simulado] [name=aceite]'); await p.click('text=Enviar mensagem'); checar((await txt(p, '.aviso-form')).includes('nada foi enviado'), 'contato: aviso');
  const s = await aba(375, { javaScriptEnabled: false }); await s.goto(url + '/produto/aurora/'); checar(await s.isVisible('#ingredientes') && await s.isVisible('#uso'), 'sem JavaScript: abas escondidas'); await s.goto(url + '/loja/'); checar(await s.locator('[data-grade] > li:visible').count() === 6, 'sem JavaScript: loja');
  // armazenamento bloqueado ou estragado não pode derrubar a loja
  const b = await aba(375); await b.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('cheio', 'QuotaExceededError'); }; Storage.prototype.getItem = () => '{quebrado'; }); await b.goto(url + '/produto/alba/'); await b.click('text=Adicionar à sacola'); checar(await txt(b, '#sacola [data-subtotal]') === 'R$ 189,00', 'armazenamento: sacola não funciona em memória');
  // movimento: a tampa se afasta com a rolagem; com movimento reduzido, fica parada
  const m = await aba(1440, { reducedMotion: 'no-preference' }); await m.goto(url + '/'); await m.waitForTimeout(300); await m.evaluate(() => scrollTo(0, 500)); await m.waitForTimeout(400); checar(/rotate\((?!0deg)/.test(await m.getAttribute('[data-tampa]', 'style') ?? ''), 'hero: tampa não girou'); checar(await m.textContent('[data-etapa]') !== '01', 'hero: etapa não mudou');
  const r = await aba(1440); await r.goto(url + '/'); await r.evaluate(() => scrollTo(0, 500)); await r.waitForTimeout(300); checar(!(await r.getAttribute('[data-tampa]', 'style')), 'movimento reduzido: tampa se mexeu');
}
const partes = await Promise.allSettled([...[375, 768, 1024, 1440].map(varrer), links(), compra(), loja(), produto(), resto()]);
partes.forEach((r) => { if (r.status === 'rejected') falhas.push(`interrompido: ${r.reason.message}`); });
await nav.close(); fechar(); falhas.forEach((f) => console.log('FALHA', f));
console.log(`${paginas.length} páginas, ${feitas} checagens, ${falhas.length} falhas`); process.exitCode = falhas.length ? 1 : 0;
