// Gera docs/capturas (hero, produto e sacola em computador e celular, mais páginas inteiras) e public/og.jpg.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { servir } from './servir.mjs';
const { url, fechar } = await servir(), nav = await chromium.launch({ channel: 'msedge' });
const salvar = async (p, nome, fullPage = false) => sharp(await p.screenshot({ fullPage })).webp({ quality: 80 }).toFile(`docs/capturas/${nome}.webp`);
async function abrir(w, caminho, h = w < 700 ? 780 : 860) {
  const p = await (await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })).newPage(); await p.goto(url + caminho);
  await p.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); }); return p;
}
const nome = (w) => (w < 700 ? 'celular' : 'computador');
await Promise.all([1440, 375].flatMap((w) => [
  abrir(w, '/').then((p) => salvar(p, `hero-${nome(w)}`).then(() => salvar(p, `inicio-${nome(w)}`, true))),
  abrir(w, '/produto/vespera/').then((p) => salvar(p, `produto-${nome(w)}`)),
  abrir(w, '/loja/').then((p) => salvar(p, `loja-${nome(w)}`)),
  abrir(w, '/sobre/').then((p) => salvar(p, `sobre-${nome(w)}`)),
  abrir(w, '/produto/aurora/').then(async (p) => { await p.click('text=Adicionar à sacola'); await p.keyboard.press('Escape'); await p.goto(url + '/produto/vespera/'); await p.click('text=Adicionar à sacola'); await p.fill('#cep', '01310-100'); await p.click('[data-frete] button'); await p.click('#titulo-sacola'); await p.evaluate(() => { document.getElementById('sacola').scrollTop = 0; }); await p.waitForTimeout(400); await salvar(p, `sacola-${nome(w)}`); }),
  abrir(w, '/checkout/').then(async (p) => { await p.evaluate(() => localStorage.setItem('olmira:sacola', '[{"slug":"aurora","qtd":1},{"slug":"vespera","qtd":1}]')); await p.reload(); await p.click('[data-exemplo]'); await p.waitForTimeout(300); await salvar(p, `checkout-${nome(w)}`); }),
]));
const og = await abrir(1200, '/', 630); await og.addStyleTag({ content: '.topo,.indicador,.acoes{display:none!important}.hero{height:630px!important}.cena{min-height:630px!important;height:630px!important;padding-top:1.5rem!important}' }); await og.waitForTimeout(200);
await sharp(await og.screenshot()).jpeg({ quality: 84 }).toFile('public/og.jpg');
await nav.close(); fechar();
