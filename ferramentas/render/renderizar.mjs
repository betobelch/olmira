// Gera as imagens de src/imagens a partir dos modelos 3D em cena.js (usa a placa de vídeo pelo Edge).
// Uso: npm run render -- [--amostras 400] [--escala 1] [--saida pasta] [nomes...]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const { values: o, positionals } = parseArgs({ allowPositionals: true, options: { amostras: { type: 'string', default: '500' }, escala: { type: 'string', default: '1' }, saida: { type: 'string', default: 'src/imagens' } } });
mkdirSync(o.saida, { recursive: true });
const M = '/ferramentas/render/node_modules/', pagina = `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"${M}three/build/three.module.js","three/examples/jsm/":"${M}three/examples/jsm/","three/addons/":"${M}three/examples/jsm/","three-mesh-bvh":"${M}three-mesh-bvh/build/index.module.js","three-gpu-pathtracer":"${M}three-gpu-pathtracer/build/index.module.js"}}</script>`;
const s = http.createServer(async (q, r) => { const c = normalize(new URL(q.url, 'http://x').pathname); if (c.length < 2) return r.writeHead(200, { 'Content-Type': 'text/html' }).end(pagina); try { const b = await readFile(join('.', c)); r.writeHead(200, { 'Content-Type': extname(c) === '.js' ? 'text/javascript' : 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); if (!c.includes('favicon')) console.log('404', c); } });
await new Promise((k) => s.listen(0, '127.0.0.1', k));
// perfil fixo: guarda a compilação dos shaders, que leva minutos na primeira vez
const nav = await chromium.launchPersistentContext(join(tmpdir(), 'olmira-render'), { channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--disable-background-timer-throttling'] });
let p;
async function abrir() { // página nova por imagem, para liberar a memória de vídeo
await p?.close(); p = await nav.newPage(); p.setDefaultTimeout(0);
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 400))); p.on('pageerror', (e) => console.log('erro:', e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/`);
await p.evaluate(async () => {
  const f = (n, u, d) => new FontFace(n, `url(/node_modules/@fontsource${u})`, d).load().then((x) => document.fonts.add(x));
  await Promise.all([f('Cormorant', '-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2', { weight: '300 700' }), f('Jost', '-variable/jost/files/jost-latin-wght-normal.woff2', { weight: '100 900' }), f('DMMono', '/dm-mono/files/dm-mono-latin-400-normal.woff2')]);
});
}
await abrir();
const bytes = (u) => Buffer.from(u.split(',')[1], 'base64');
/** Suaviza o ruído do traçado sem borrar bordas: média dos vizinhos de cor parecida. */
function limpar(d, w, h, c) {
  const o = Buffer.from(d), R = 3, corte = 24;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * c; let a = 0, b = 0, g = 0, p = 0;
    for (let v = Math.max(0, y - R); v <= Math.min(h - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(w - 1, x + R); u++) { const j = (v * w + u) * c, e = Math.abs(d[j] - d[i]) + Math.abs(d[j + 1] - d[i + 1]) + Math.abs(d[j + 2] - d[i + 2]); if (e > corte * 2) continue; const k = 1 - e / (corte * 2 + 1); a += d[j] * k; b += d[j + 1] * k; g += d[j + 2] * k; p += k; }
    o[i] = a / p; o[i + 1] = b / p; o[i + 2] = g / p;
  }
  return o;
}
async function montar(imagem, mascara) {
  const { data, info: { width: w, height: h } } = await sharp(bytes(imagem)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), d = limpar(data, w, h, 3);
  if (!mascara) return sharp(d, { raw: { width: w, height: h, channels: 3 } });
  const m = await sharp(bytes(mascara)).ensureAlpha().extractChannel(3).raw().toBuffer(), o = Buffer.alloc(w * h * 4), F = [d[0], d[1], d[2]];
  // tira da borda a cor do fundo que se misturou no serrilhado
  for (let i = 0; i < w * h; i++) { const a = m[i] / 255; for (let k = 0; k < 3; k++) o[i * 4 + k] = a > 0.02 ? Math.max(0, Math.min(255, (d[i * 3 + k] - F[k] * (1 - a)) / a)) : F[k]; o[i * 4 + 3] = m[i]; }
  return sharp(o, { raw: { width: w, height: h, channels: 4 } });
}
const nomes = positionals.length ? positionals : await p.evaluate(() => import('/ferramentas/render/cena.js').then((m) => m.NOMES));
for (const n of nomes) {
  const t = Date.now(); if (n !== nomes[0]) await abrir();
  const { imagem, mascara } = await p.evaluate(([n, a, e]) => import('/ferramentas/render/cena.js').then((m) => m.renderizar(n, a, e)), [n, +o.amostras, +o.escala]);
  await (await montar(imagem, mascara)).webp({ quality: 90, alphaQuality: 95, smartSubsample: true }).toFile(join(o.saida, `${n}.webp`));
  console.log(n, ((Date.now() - t) / 1000).toFixed(1) + 's');
}
await nav.close(); s.close();
