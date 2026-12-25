import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { adicionar, alterar, remover, sanear, calcularFrete, totais, buscarCupom, MAXIMO } from '../src/lib/sacola.ts';
import { catalogo } from '../src/lib/catalogo.ts';
import { reais } from '../src/lib/dinheiro.ts';
import marca from '../src/dados/marca.json' with { type: 'json' };
import editorial from '../src/dados/editorial.json' with { type: 'json' };

const produtos = await catalogo.listar(), slugs = produtos.map((p) => p.slug);

test('adicionar soma o mesmo produto e respeita o limite', () => {
  let s = adicionar([], 'alba'); s = adicionar(s, 'alba', 2); assert.deepEqual(s, [{ slug: 'alba', qtd: 3 }]);
  assert.equal(adicionar(s, 'alba', 50)[0].qtd, MAXIMO);
});
test('alterar nunca passa de 1 a máximo; remover tira só o produto pedido', () => {
  const s = adicionar(adicionar([], 'alba'), 'aurora');
  assert.equal(alterar(s, 'alba', 0)[0].qtd, 1); assert.deepEqual(remover(s, 'alba'), [{ slug: 'aurora', qtd: 1 }]);
});
test('dados estragados no navegador não quebram a sacola', () => {
  assert.deepEqual(sanear('x', slugs), []); assert.deepEqual(sanear(null, slugs), []);
  assert.deepEqual(sanear([{ slug: 'alba', qtd: '2' }, { slug: 'alba', qtd: 1 }, { slug: 'sumiu', qtd: 1 }, null, { slug: 'aurora', qtd: -3 }, { slug: 'ocaso', qtd: 1e9 }], slugs), [{ slug: 'alba', qtd: 2 }, { slug: 'ocaso', qtd: MAXIMO }]);
});
test('totais: subtotal, cupom e frete', () => {
  const precos = [{ slug: 'a', preco: 18900 }, { slug: 'b', preco: 32905 }];
  assert.deepEqual(totais([{ slug: 'a', qtd: 2 }, { slug: 'b', qtd: 1 }], precos, ' boasvindas ', 1690), { subtotal: 70705, desconto: 7071, frete: 1690, total: 65324, quantidade: 3 });
  assert.equal(totais([{ slug: 'a', qtd: 1 }], precos, 'NAOEXISTE').desconto, 0); assert.equal(buscarCupom(''), null);
});
test('frete por região, grátis acima do valor e CEP inválido', () => {
  assert.equal(calcularFrete('01310-100', 10000)!.opcoes[0].valor, 1690);
  assert.equal(calcularFrete('01310-100', 60000)!.opcoes[0].valor, 0); assert.equal(calcularFrete('01310-100', 60000)!.opcoes[1].valor, 2990);
  for (const c of ['', '123', '00000-000', '123456789']) assert.equal(calcularFrete(c, 1), null);
  for (let d = 0; d <= 9; d++) assert.ok(calcularFrete(`${d}1234567`, 1), `prefixo ${d}`);
});
test('preço em reais', () => assert.equal(reais(38900), 'R$\u00a0389,00'));
test('catálogo coerente: referências, preços e imagens', () => {
  assert.equal(produtos.length, 6); const imagens = readdirSync('src/imagens');
  for (const p of produtos) {
    p.combina.forEach((c) => assert.ok(slugs.includes(c) && c !== p.slug)); assert.ok(Number.isInteger(p.preco) && p.preco > 0);
    if (p.precoAnterior) assert.ok(p.precoAnterior > p.preco);
    for (const t of ['frasco', 'cena', 'textura']) assert.ok(imagens.includes(`${p.slug}-${t}.webp`), `${p.slug}-${t}`);
  }
  for (const s of [marca.produtoHero, marca.produtoDestaque, ...editorial.rotina.map((r) => r.produto), ...editorial.ingredientes.flatMap((i) => i.em)]) assert.ok(slugs.includes(s), s);
});
test('sem promessas de resultado ou urgência falsa nos textos', () => {
  const textos = [...readdirSync('src/dados').map((f) => `src/dados/${f}`), ...readdirSync('src/conteudo/diario').map((f) => `src/conteudo/diario/${f}`)].map((f) => readFileSync(f, 'utf8')).join('\n');
  assert.doesNotMatch(textos, /elimin|cura\b|rejuvenesc|garantid|milagr|comprovad|clinicamente|só restam|últimas unidades/i);
});
