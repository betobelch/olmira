// Serve dist/ como a produção: gzip, 404 e os cabeçalhos de public/_headers.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize } from 'node:path';

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const comuns = Object.fromEntries(readFileSync('public/_headers', 'utf8').split(/\n\s*\n/)[0].split('\n').slice(1).filter(Boolean).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));

export function servir(porta = 0) {
  const s = http.createServer(async (req, res) => {
    let caminho = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replaceAll('\\', '/');
    if (caminho.endsWith('/')) caminho += 'index.html';
    let corpo, status = 200;
    try { corpo = await readFile(join('dist', caminho)); } catch { status = 404; caminho = '/404.html'; corpo = await readFile('dist/404.html'); }
    const tipo = tipos[extname(caminho)] ?? 'application/octet-stream';
    const h = { ...comuns, 'Content-Type': tipo, 'Cache-Control': caminho.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'no-cache' };
    if (/text|xml|javascript/.test(tipo)) { corpo = gzipSync(corpo); h['Content-Encoding'] = 'gzip'; }
    res.writeHead(status, h).end(corpo);
  });
  return new Promise((ok) => s.listen(porta, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}`, fechar: () => s.close() })));
}
if (process.argv[1]?.endsWith('servir.mjs')) console.log((await servir(Number(process.argv[2] ?? 4400))).url);
