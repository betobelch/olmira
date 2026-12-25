<div align="center">

# Olmira

**Loja virtual demonstrativa de cosméticos de luxo, da vitrine ao checkout simulado.**

![Astro](https://img.shields.io/badge/Astro-7-3e2b26) ![TypeScript](https://img.shields.io/badge/TypeScript-estrito-8c7568) ![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-b9785a)

Português · [English](README.en.md) · [Ver a loja](https://olmira.bittracos.workers.dev)

![Hero no computador](docs/capturas/hero-computador.webp)

</div>

Loja demonstrativa. Marca e produtos fictícios. Nenhuma compra é realizada. O nome foi pesquisado em 24/12/2026 e nenhuma marca de cosméticos chamada Olmira apareceu; isso não substitui consulta ao INPI.

## O problema

Marcas de beleza vendem sensação, e temas prontos de loja mostram grades iguais para todo mundo. Para convencer uma marca premium a encomendar um e-commerce, é preciso mostrar a experiência inteira funcionando, não uma imagem.

## A solução

- Hero em que a tampa do pote gira e se afasta com a rolagem, sobre o nome da marca em tela cheia.
- Linha de seis produtos organizada pelas horas do dia, da primeira água (06h30) à noite (22h00).
- Loja com filtros e ordenação no endereço, busca, favoritos, página de produto com zoom e abas.
- Sacola lateral com quantidade, cupom e frete simulado por CEP; checkout visual, sem campos de cartão.
- Sobre, Ciência, Diário e Contato em layout editorial.
- Todo o conteúdo em JSON e Markdown, e uma camada de dados pronta para trocar de fonte.

As imagens são originais: os frascos e as texturas foram modelados por código e renderizados com traçado de raios (`ferramentas/render`).

## Tecnologias

Astro 7 (páginas estáticas), TypeScript, CSS com variáveis, Motion (só no hero), `<dialog>` nativo, `node:test`, Playwright com axe-core. Renders com three.js e three-gpu-pathtracer.

## Resultado

Medido em 24/12/2026, no computador de desenvolvimento, com o Lighthouse:

| Página | Desempenho | Acessibilidade | Boas práticas | SEO | Maior elemento visível |
| --- | --- | --- | --- | --- | --- |
| Início, celular | 100 | 100 | 100 | 100 | 1,5 s |
| Loja, celular | 100 | 100 | 100 | 100 | 1,4 s |
| Produto, celular | 100 | 100 | 100 | 100 | 1,1 s |
| Ciência, celular | 100 | 100 | 100 | 100 | 1,0 s |
| Início, computador | 100 | 100 | 100 | 100 | 0,3 s |

8 testes automatizados e 282 checagens no navegador, sem falhas, em 375, 768, 1024 e 1440 px. A página inicial carrega 294 KiB no celular.

## Capturas

| | Computador | Celular |
| --- | --- | --- |
| Hero | [ver](docs/capturas/hero-computador.webp) | [ver](docs/capturas/hero-celular.webp) |
| Página inicial inteira | [ver](docs/capturas/inicio-computador.webp) | [ver](docs/capturas/inicio-celular.webp) |
| Loja | [ver](docs/capturas/loja-computador.webp) | [ver](docs/capturas/loja-celular.webp) |
| Produto | [ver](docs/capturas/produto-computador.webp) | [ver](docs/capturas/produto-celular.webp) |
| Sacola | [ver](docs/capturas/sacola-computador.webp) | [ver](docs/capturas/sacola-celular.webp) |
| Checkout | [ver](docs/capturas/checkout-computador.webp) | [ver](docs/capturas/checkout-celular.webp) |
| Sobre | [ver](docs/capturas/sobre-computador.webp) | [ver](docs/capturas/sobre-celular.webp) |

## Como rodar

Requer Node 22.18 ou mais novo.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # gera dist/
npm test           # regras da sacola, frete, cupom e catálogo
npm run verificar  # navegador: acessibilidade, larguras e jornada de compra (usa o Edge)
```

## Como adaptar a uma marca

| O que | Onde |
| --- | --- |
| Nome, assinatura, menu, aviso, endereço do site | `src/dados/marca.json` |
| Produtos, preços (em centavos), ingredientes | `src/dados/produtos.json` |
| Frete, frete grátis e cupons | `src/dados/loja.json` |
| Princípios, rotina e glossário | `src/dados/editorial.json` |
| Avaliações | `src/dados/avaliacoes.json` |
| Artigos do diário | `src/conteudo/diario/*.md` |
| Cores, espaços, raios e nomes das fontes | `src/estilos/tokens.css` |
| Arquivos das fontes | `src/estilos/base.css` e `src/layouts/Base.astro` |
| Imagens | `src/imagens/` |

- **Imagens:** cada produto usa `<slug>-frasco.webp` (fundo transparente, 4:5), `<slug>-cena.webp` (4:5) e `<slug>-textura.webp` (5:4). O hero usa `hero-pote.webp` e `hero-tampa.webp`, com o mesmo enquadramento quadrado. `linha.webp` (8:5) abre a página Sobre. O Astro gera os tamanhos menores.
- **Nome da marca:** `larguraNome` é a largura do nome em maiúsculas, medida em `em`. Se o nome não couber na tela, aumente o valor; se sobrar espaço, diminua.
- **Render próprio:** `cd ferramentas/render && npm install`, edite `cena.js` e rode `npm run render` na raiz. Precisa de placa de vídeo e do Edge. A primeira imagem demora minutos por causa da compilação.
- **Página de componentes:** `/referencia/` reúne tokens, botões, campos e cartões. Fica fora do menu e dos buscadores.

### Ligar a uma plataforma real

As páginas só conhecem a interface `FonteCatalogo`, em `src/lib/catalogo.ts`. Para usar Shopify, Nuvemshop ou WooCommerce, escreva outra fonte com `listar()` e `buscar()` e troque a última linha do arquivo. Para uma loja real ainda faltam:

- **Pagamento:** provedor com ambiente próprio (Mercado Pago, Pagar.me, Stripe) e confirmação do pedido no servidor. O preço precisa ser recalculado no servidor, nunca aceito do navegador.
- **Estoque e pedidos:** banco ou plataforma com reserva, variações e e-mails do pedido.
- **Frete real:** cotação com Correios ou transportadoras, com peso e medidas.
- **Painel administrativo:** o da plataforma escolhida.
- **Conteúdo legal:** registro ou notificação na Anvisa, FPS do protetor, lista INCI completa, política de troca, CNPJ e responsável pelos dados (LGPD).
- **Formulários:** contato e carta mensal hoje só validam; precisam de um destino.

## Decisões de design

- **As horas do dia organizam a linha.** Dão nome aos produtos e ordem à vitrine, em vez de uma grade genérica.
- **O cobre só aparece em detalhes:** linhas, pontos e ícones ativos. Em texto pequeno ele é escurecido (`--cobre-texto`), porque o tom original não tem contraste para leitura.
- **Tampa e pote são duas imagens do mesmo render.** A animação só move `transform`, sem 3D no navegador.
- **Tampa e paralaxe não existem com movimento reduzido.** Sem JavaScript, os textos e a loja continuam visíveis.
- **Avaliações são marcadas como exemplo** e não entram nos dados estruturados. O produto aparece como indisponível no schema.org, para nenhum buscador anunciar algo que não existe.
- **Checkout sem coleta:** nada do que se digita é enviado ou guardado; só o resumo do pedido passa para a confirmação.

## Estrutura

```
src/dados        conteúdo editável        src/lib       catálogo, sacola, frete, schema
src/conteudo     artigos                  src/scripts   comportamento no navegador
src/components   peças da página          src/pages     páginas
src/estilos      tokens e base            ferramentas   verificação, capturas e render
```

## Publicação

`wrangler.jsonc` está pronto para o Cloudflare (arquivos estáticos). Antes, troque `site.url` em `marca.json`, rode `npm run build` e depois `npx wrangler deploy`.

## Licença

[MIT](LICENSE). Fontes Cormorant Garamond, Jost e DM Mono sob a SIL Open Font License.

---

Feito por **Roberto Belchior** · [Bit & Traço](https://any.bittracos.workers.dev)
