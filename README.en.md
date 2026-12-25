<div align="center">

# Olmira

**A demo online store for luxury cosmetics, from the storefront to a simulated checkout.**

![Astro](https://img.shields.io/badge/Astro-7-3e2b26) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-8c7568) ![License](https://img.shields.io/badge/license-MIT-b9785a)

[Português](README.md) · English · [View the store](https://olmira.bittracos.workers.dev)

![Hero on desktop](docs/capturas/hero-computador.webp)

</div>

Demo store. Fictional brand and products. No purchase takes place. The name was searched on 24 December 2026 and no cosmetics brand called Olmira came up; that does not replace a trademark search. The site itself is in Brazilian Portuguese.

## The problem

Beauty brands sell a feeling, and off-the-shelf store themes show everyone the same grid. To win a premium brand over, you have to show the whole experience working, not a picture of it.

## The solution

- A hero where the jar's lid turns and moves away as you scroll, over the brand name at full width.
- A line of six products arranged by the hours of the day, from 06:30 to 22:00.
- A shop with filters and sorting kept in the URL, search, favourites, and product pages with zoom and tabs.
- A side bag with quantities, a coupon and simulated shipping by postcode; a visual checkout with no card fields.
- About, Science, Journal and Contact in an editorial layout.
- All content in JSON and Markdown, behind a data layer that can switch source.

The images are original: bottles and textures were modelled in code and path traced (`ferramentas/render`).

## Technologies

Astro 7 (static pages), TypeScript, CSS variables, Motion (hero only), native `<dialog>`, `node:test`, Playwright with axe-core. Renders with three.js and three-gpu-pathtracer.

## Results

Measured on 24 December 2026 on the development machine, with Lighthouse:

| Page | Performance | Accessibility | Best practices | SEO | Largest contentful paint |
| --- | --- | --- | --- | --- | --- |
| Home, mobile | 100 | 100 | 100 | 100 | 1.5 s |
| Shop, mobile | 100 | 100 | 100 | 100 | 1.4 s |
| Product, mobile | 100 | 100 | 100 | 100 | 1.1 s |
| Science, mobile | 100 | 100 | 100 | 100 | 1.0 s |
| Home, desktop | 100 | 100 | 100 | 100 | 0.3 s |

8 automated tests and 282 browser checks, no failures, at 375, 768, 1024 and 1440 px. The home page loads 294 KiB on mobile.

## Screenshots

| | Desktop | Mobile |
| --- | --- | --- |
| Hero | [view](docs/capturas/hero-computador.webp) | [view](docs/capturas/hero-celular.webp) |
| Full home page | [view](docs/capturas/inicio-computador.webp) | [view](docs/capturas/inicio-celular.webp) |
| Shop | [view](docs/capturas/loja-computador.webp) | [view](docs/capturas/loja-celular.webp) |
| Product | [view](docs/capturas/produto-computador.webp) | [view](docs/capturas/produto-celular.webp) |
| Bag | [view](docs/capturas/sacola-computador.webp) | [view](docs/capturas/sacola-celular.webp) |
| Checkout | [view](docs/capturas/checkout-computador.webp) | [view](docs/capturas/checkout-celular.webp) |
| About | [view](docs/capturas/sobre-computador.webp) | [view](docs/capturas/sobre-celular.webp) |

## Running it

Requires Node 22.18 or newer.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # writes dist/
npm test           # bag, shipping, coupon and catalogue rules
npm run verificar  # browser: accessibility, widths and the purchase journey (uses Edge)
```

## Adapting it to a brand

| What | Where |
| --- | --- |
| Name, tagline, menu, notice, site address | `src/dados/marca.json` |
| Products, prices (in cents), ingredients | `src/dados/produtos.json` |
| Shipping, free shipping and coupons | `src/dados/loja.json` |
| Principles, routine and glossary | `src/dados/editorial.json` |
| Reviews | `src/dados/avaliacoes.json` |
| Journal articles | `src/conteudo/diario/*.md` |
| Colours, spacing, radii and font names | `src/estilos/tokens.css` |
| Font files | `src/estilos/base.css` and `src/layouts/Base.astro` |
| Images | `src/imagens/` |

- **Images:** each product uses `<slug>-frasco.webp` (transparent, 4:5), `<slug>-cena.webp` (4:5) and `<slug>-textura.webp` (5:4). The hero uses `hero-pote.webp` and `hero-tampa.webp`, sharing one square frame. `linha.webp` (8:5) opens the About page. Astro generates the smaller sizes.
- **Brand name:** `larguraNome` is the width of the uppercase name in `em`. Raise it if the name does not fit, lower it if there is room left.
- **Your own renders:** `cd ferramentas/render && npm install`, edit `cena.js`, then run `npm run render` from the root. It needs a GPU and Edge. The first image takes minutes to compile.
- **Component page:** `/referencia/` gathers tokens, buttons, fields and cards. It is out of the menu and hidden from search engines.

### Connecting a real platform

Pages only know the `FonteCatalogo` interface in `src/lib/catalogo.ts`. For Shopify, Nuvemshop or WooCommerce, write another source with `listar()` and `buscar()` and change the last line of the file. A real store still needs:

- **Payment:** a provider with its own hosted environment, and server-side order confirmation. Prices must be recalculated on the server, never trusted from the browser.
- **Stock and orders:** a database or platform with reservations, variants and order emails.
- **Real shipping:** carrier quotes based on weight and size.
- **Admin panel:** the one from the chosen platform.
- **Legal content:** regulator registration, the sunscreen's SPF, full INCI lists, returns policy, company details and a data controller.
- **Forms:** contact and newsletter only validate today; they need a destination.

## Design decisions

- **The hours of the day organise the line.** They name the products and order the storefront, instead of a generic grid.
- **Copper is kept for details:** lines, dots and active icons. Small text uses a darker version, because the original tone lacks reading contrast.
- **Lid and jar are two images from the same render.** The animation only moves `transform`; there is no 3D in the browser.
- **Lid motion and parallax are off with reduced motion.** Without JavaScript, texts and the shop stay visible.
- **Reviews are labelled as examples** and left out of structured data. Products are marked unavailable in schema.org, so no search engine advertises something that does not exist.
- **The checkout collects nothing:** what you type is neither sent nor stored; only the order summary reaches the confirmation page.

## Structure

```
src/dados        editable content         src/lib       catalogue, bag, shipping, schema
src/conteudo     articles                 src/scripts   browser behaviour
src/components   page pieces              src/pages     pages
src/estilos      tokens and base          ferramentas   checks, screenshots and renders
```

## Deployment

`wrangler.jsonc` is ready for Cloudflare (static files). First set `site.url` in `marca.json`, then run `npm run build` and `npx wrangler deploy`.

## License

[MIT](LICENSE). Cormorant Garamond, Jost and DM Mono under the SIL Open Font License.

---

Made by **Roberto Belchior** · [Bit & Traço](https://any.bittracos.workers.dev)
