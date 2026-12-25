// Folha de contato para conferir os renders: node folha.mjs <pasta> <saida.png>
import sharp from 'sharp'; import { readdirSync } from 'node:fs';
const [, , dir, out] = process.argv, f = readdirSync(dir).filter((x) => x.endsWith('.webp')), T = 330, C = 6;
const c = await Promise.all(f.map(async (n, i) => ({ input: await sharp(`${dir}/${n}`).resize(T, T, { fit: 'contain', background: { r: 246, g: 228, b: 217, alpha: 1 } }).flatten({ background: '#F6E4D9' }).png().toBuffer(), left: (i % C) * T, top: Math.floor(i / C) * T })));
await sharp({ create: { width: C * T, height: Math.ceil(f.length / C) * T, channels: 3, background: '#F6E4D9' } }).composite(c).png().toFile(out); console.log(f.join(' '));
