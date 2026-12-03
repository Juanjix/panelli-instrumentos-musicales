# PANELLI: working notes for Claude

A commercial demo storefront for a musical-instrument store in Bahía Blanca. Read `README.md` first, then the RFCs in `docs/rfc/`. They are the source of truth for scope and decisions. This file only lists the durable rules.

## Work in RFCs

- Each RFC is implemented, validated and documented. Then **stop and wait for explicit approval**. Never start the next RFC on your own.
- Status: RFC-001 to RFC-004 and RFC-005.3 are approved. RFC-005 (release) and RFC-005.1 (real store photos) wait for approval. RFC-006.1 (art-direction exploration, prototypes only in `docs/design/rfc-006.1/`) is accepted with direction C, Damero. RFC-006.2 (Damero production identity) is implemented and waits for owner approval before any release. The demo is feature-complete: only fixes, docs and deployment from here, unless an RFC says otherwise.
- Each RFC report goes in `docs/rfc/RFC-xxx-*.md`, and its evidence in `docs/evidence/rfc-xxx/`. Report only results from commands that were actually run.
- Commit locally after validation. The remote is `origin` = https://github.com/Juanjix/panelli-instrumentos-musicales (public; owner-managed), default branch `main`. Never force-push, rewrite pushed history, change visibility or put tokens in remote URLs.
- Deployment target: Vercel (Next.js defaults, Node 22 via `engines`/`.nvmrc`, pinned pnpm, no env vars). The presenter's guide is `docs/DEMO_GUIDE.md`.

## Content and data rules

- Customer-facing text is in natural Argentinian Spanish (voseo). Prices are whole ARS, always formatted with `formatARS`.
- **Never invent** business data, specs, testimonials, policies or delivery times. Unknown values are `null` in `src/config/site.ts`, shown as "A confirmar" or "Dato no disponible".
- Product images are temporary SVG illustrations (`InstrumentArt`). Only owned or licensed photos may replace them (see `docs/assets/manifest.md`).
- Store photos (RFC-005.1) live in `src/data/store-photos.ts` and are used only on editorial/store surfaces, never as a SKU image. The committed originals are crop-only. Don't use photos of identifiable people without recorded consent.
- Private review assets (RFC-006.2): the owner's provisional logo SVGs and the treated store photos live only in `public/_review/`, which is ignored by Git and Vercel. They are not approved for public use.
  - Never commit, publish or deploy anything from that folder, or screenshots that show it.
  - Move logo files to `public/brand/` only after the owner approves their public use.
  - `src/config/review-assets.ts` resolves them at build time. Without the folder, or with `PANELLI_REVIEW_ASSETS=off pnpm build`, the store falls back to the typeset wordmark and the original photos. Public evidence is captured from that fallback build.
  - Photo treatment must stay non-destructive and realistic: exposure, white balance, contrast, restrained grading, moderate denoise, conservative sharpening, conventional upscaling, crop. Never invent detail or change how the store looks, and keep the originals.
- The academy logo variant is not used: no academy service is confirmed.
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
- Admin UI: compact tables (`src/components/admin/ui.tsx`), no dashboard templates. The "acceso público, no es un panel seguro" notice must stay visible. Reset removes only `panelli:*` keys.
- Import: `src/domain/import.ts` is pure; `src/lib/spreadsheet.ts` reads files locally (Papa Parse, read-excel-file). SKU is the upsert key. Never write partially. Regenerate fixtures with `pnpm fixtures:import`; fixture data must stay fictional ("Marca Demo").

## Design

The current direction is "Damero" (RFC-006.2, pending release approval; it replaces Taller). Details and contrast ratios are in `docs/rfc/RFC-006.2-damero-identity.md`.

- **Tokens** (`src/app/globals.css`): use semantic names only, never hardcoded colours.
  - Surfaces: `surface`, `surface-raised`, `tile`.
  - Text: `ink`, `muted`.
  - Rules: `line`.
  - Brand: `brand` (burgundy, primary actions), `red` (rules, underlines and the cart badge; never body text, since it is 4.49:1 on surface).
  - Focus: `focus` (turquoise ink).
  - Status: `stock-ok`, `stock-low`, `stock-out`, `error`. These stay separate from brand colours.
- **Type**: Inter Display for headlines and product names, Hanken Grotesk for UI, body and prices (`tabular` numerals). Both are self-hosted.
- **The lyre is the primary symbol** (`BrandLogo`). The horizontal logo is never smaller than 28 px high; the standalone lyre is used for compact places and never below 24 px in UI.
- **The checker (`.checker`) is a restrained signature**: hero floor strip, footer edge and small marks only. Never use it as a background pattern.
- **Composition**: commercial surfaces stay light, with no large burgundy fields.
  - No eyebrows above headings, no stat strips, no section numbers unless the content is a real sequence (checkout steps).
  - No one-sided accent bars.
  - Pill buttons are for actions only.
- The admin takes tokens, type and logo only. Keep its layout and density.

An approved design RFC may revise any of this. Without one, don't redesign approved screens.

## Design Skills and Workflow

Installed in RFC-005.3 with project scope. Both load at session start, so restart after changing them.

- **Frontend Design** (`frontend-design@anthropic-plugin-directory`, v1.1.1, enabled in `.claude/settings.json`). Invoke with `/frontend-design:frontend-design <brief>`.
  - **Leads creative exploration**: visual identity, art direction, typography, colour systems, layout and composition, and distinctive implementation.
  - Use it at the start of a design RFC, before writing UI code.
- **Impeccable** (official skill files from `pbakaus/impeccable` v4.13.1, copied to `.claude/skills/impeccable`; no hooks, no subagents). Invoke with `/impeccable <command> <target>`, e.g. `critique`, `audit`, `polish`, `typeset`, `colorize`, `layout`.
  - **Evaluates and refines**: critique, quality and accessibility audits, consistency, generic-pattern detection, final polish.
  - Use it on implemented screens, one narrow target at a time.
  - Its `scripts/impeccable` launcher downloads a checksummed engine binary from GitHub releases on first use. Run it only through normal Bash approval.
  - Don't enable `/impeccable hooks on`, `live` mode or `init`/`document` (which write `PRODUCT.md`/`DESIGN.md`) unless an approved RFC asks for it.

Workflow for a design RFC:
1. Explore with Frontend Design, grounded in the real store, products and photos.
2. Implement.
3. Run `/impeccable critique` and `/impeccable audit` on the changed surfaces.
4. Fix what is ranked first.
5. Validate as below.

Precedence when instructions conflict:
1. Explicit owner requirements.
2. Approved project constraints (this file, the RFCs).
3. Functional and security requirements.
4. Frontend Design, for creative exploration.
5. Impeccable, for evaluation and refinement.

The skills never override business data rules, architecture, commerce or admin behaviour, accessibility or the validation suite. Avoid generic AI aesthetics: no template hero, stat strip, gradient accent or card grid by default. Every choice must come from the store's own world.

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
