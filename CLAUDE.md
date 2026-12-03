# PANELLI: working notes for Claude

A commercial demo storefront for a musical-instrument store in Bahía Blanca. Read `README.md` first, then the RFCs in `docs/rfc/`. They are the source of truth for scope and decisions. This file only lists the durable rules.

## Work in RFCs

- Each RFC is implemented, validated and documented. Then **stop and wait for explicit approval**. Never start the next RFC on your own.
- Status: RFC-001, RFC-002 and RFC-003.1 are approved. RFC-003 (commerce) is the latest. RFC-004 (administration) has not started. Some items are already noted for RFC-005.
- Each RFC report goes in `docs/rfc/RFC-xxx-*.md`, and its evidence in `docs/evidence/rfc-xxx/`. Report only results from commands that were actually run.
- Commit locally after validation. There is no GitHub repository, because the environment blocks creating it.

## Content and data rules

- Customer-facing text is in natural Argentinian Spanish (voseo). Prices are whole ARS, always formatted with `formatARS`.
- **Never invent** business data, specs, testimonials, policies or delivery times. Unknown values are `null` in `src/config/site.ts`, shown as "A confirmar" or "Dato no disponible".
- Product images are temporary SVG illustrations (`InstrumentArt`). Only owned or licensed photos may replace them (see `docs/assets/manifest.md`).
- No real database, auth, payments or personal data. No secrets in the repo, and `.env*` is gitignored.
- Checkout is simulated. Never collect names, ID numbers, addresses or card or bank data. Never present a demo order as a real payment.

## Architecture

- Next.js 16 (App Router, `cacheComponents`), React 19, TypeScript 5.9.3 (exact pin, strict, `noUncheckedIndexedAccess`), Tailwind v4 tokens in `src/app/globals.css`.
- `src/domain/`: pure types and logic, with no React or Next imports.
  - `cart.ts`: cart lines, SKU index, validation and totals.
  - `order.ts`: quotes and demo order snapshots.
- `src/repositories/`:
  - `getCatalog()` is the single replacement point for catalog data, including `getSkuIndex()` for prices and stock.
  - `orders.ts` holds the `OrderRepository` contract. RFC-004 must read storefront orders through it.
- `src/stores/cart-store.ts`: Zustand with versioned persistence. It stores SKU and quantity only, and is hydrated manually by `CartHydrator`. Prices and stock are always re-resolved from the catalog.
- `src/config/commerce.ts`: illustrative delivery and payment options.
- Motion (RFC-003.1):
  - GSAP and ScrollTrigger live only in client islands under `src/components/motion/`.
  - Hidden states apply only under `html[data-motion]`.
  - Respect `prefers-reduced-motion`.
  - Don't animate catalog results or commerce UI.
- Server pages pass serializable data to client components. Never pass callbacks across that boundary.

## Design

Use the approved "Taller" direction: paper and ivory surfaces, ink rules, copper accent, Newsreader plus IBM Plex. Avoid generic dashboard styling, card grids, gradients and extra animation. Don't redesign approved screens.

## Validation

```bash
pnpm lint && pnpm typecheck && pnpm build
pnpm start -p 3000 &
PW_CHROMIUM_PATH=/path/to/chrome BASE_URL=http://localhost:3000 pnpm test:e2e
```

- Playwright projects:
  - `domain`: pure tests, no browser.
  - `desktop`: 1440 px.
  - `mobile`: 375 px.
- Also check 320, 375, 390, 768, 1024 and 1440 px for horizontal overflow, console errors and hydration errors.
