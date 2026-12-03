# PANELLI: working notes for Claude

A commercial demo storefront for a musical-instrument store in Bahía Blanca. Read `README.md` first, then the RFCs in `docs/rfc/`. They are the source of truth for scope and decisions. This file only lists the durable rules.

## Work in RFCs

- Each RFC is implemented, validated and documented. Then **stop and wait for explicit approval**. Never start the next RFC on your own.
- Status: RFC-001 to RFC-004 are approved. RFC-005 (release) and RFC-005.1 (real store photos) wait for approval. The demo is feature-complete: only fixes, docs and deployment from here, unless an RFC says otherwise.
- Each RFC report goes in `docs/rfc/RFC-xxx-*.md`, and its evidence in `docs/evidence/rfc-xxx/`. Report only results from commands that were actually run.
- Commit locally after validation. The remote is `origin` = https://github.com/Juanjix/panelli-instrumentos-musicales (public; owner-managed), default branch `main`. Never force-push, rewrite pushed history, change visibility or put tokens in remote URLs.
- Deployment target: Vercel (Next.js defaults, Node 22 via `engines`/`.nvmrc`, pinned pnpm, no env vars). The presenter's guide is `docs/DEMO_GUIDE.md`.

## Content and data rules

- Customer-facing text is in natural Argentinian Spanish (voseo). Prices are whole ARS, always formatted with `formatARS`.
- **Never invent** business data, specs, testimonials, policies or delivery times. Unknown values are `null` in `src/config/site.ts`, shown as "A confirmar" or "Dato no disponible".
- Product images are temporary SVG illustrations (`InstrumentArt`). Only owned or licensed photos may replace them (see `docs/assets/manifest.md`).
- Store photos (RFC-005.1) live in `src/data/store-photos.ts` and are used only on editorial/store surfaces, never as a SKU image. Crop only: no grading or upscaling. Don't use photos of identifiable people without recorded consent.
- No real database, auth, payments or personal data. No secrets in the repo, and `.env*` is gitignored.
- Keep the demo non-indexable (root metadata `robots: { index: false, follow: false }`, `src/app/robots.ts`, `X-Robots-Tag` in `next.config.ts`). These are not access controls.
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
  - Readiness is per island: wrap every animated root with `createMotionIsland()` (`data-motion-island`). Never rely on a document-wide ready flag to reveal content.
  - Don't animate catalog results or commerce UI.
- Server pages pass serializable data to client components. Never pass callbacks across that boundary.
- Route groups (RFC-004):
  - The storefront is `src/app/(tienda)/`, with `StorefrontShell`.
  - The admin is `src/app/admin/`, with `AdminShell`.
  - The root layout holds only html/body, `MotionScript` and `CartHydrator`. Don't put store chrome there.
- Effective catalogue (RFC-004):
  - The seed in `src/data/mock/` is immutable and is what the server renders.
  - Admin edits live in a validated, versioned localStorage overlay (`panelli:catalog`), owned by `src/stores/catalog-store.ts`.
  - Write only through `commit()`, which sanitizes and writes atomically; check its result.
  - Client code reads `useEffectiveCatalog()`: `published` and `skuIndex` for selling, `all` for the admin.
  - Storefront islands must render the server children until `active` (hydrated and overlay non-empty), then recompute with the same pure functions. Never read localStorage in Server Components.
- Inventory rule: for variant products, parent price = minimum variant price and parent stock = sum (`normalizeProduct`). Archived products are never sold. Orders are snapshots and are never rewritten.
- Admin UI: compact Taller tables (`src/components/admin/ui.tsx`), no dashboard templates. The "acceso público, no es un panel seguro" notice must stay visible. Reset removes only `panelli:*` keys.
- Import: `src/domain/import.ts` is pure; `src/lib/spreadsheet.ts` reads files locally (Papa Parse, read-excel-file). SKU is the upsert key. Never write partially. Regenerate fixtures with `pnpm fixtures:import`; fixture data must stay fictional ("Marca Demo").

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
- Also check 320, 375, 390, 768, 1024 and 1440 px for horizontal overflow, console errors and hydration errors, on storefront and admin routes, with a local overlay loaded.
- Don't run Prettier over the repo (there is no config; it reformats unrelated files).
