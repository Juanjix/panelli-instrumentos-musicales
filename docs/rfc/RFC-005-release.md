# RFC-005 · Final polish and commercial demo release

Status: validated locally; waiting for approval. Base: `a710dec` (RFC-004).

**Release status**: ready to publish. Two steps are blocked on owner access:
- **Push to GitHub**: this environment has read access to the repository but no write access.
- **Vercel deploy**: no Vercel CLI or credentials are available here.

Exact commands for the owner are in [Owner actions](#owner-actions). No deployment URL exists yet.

## Bugs fixed

1. **Motion readiness was global** (noted in RFC-003 and RFC-004).
   - **Before**: one successful island set `html[data-motion-ready]`. The 2.5 s failsafe then assumed every island was fine, so a failing island could keep its content hidden. An exception inside `gsap.matchMedia().add` also left GSAP's internal context pointing at the failed island.
   - **Now**: readiness is per island.
     - Island roots carry `data-motion-island` (`""` → `ready` | `failed`).
     - `createMotionIsland()` in `src/components/motion/gsap.ts` wraps each setup in `try/catch`. On failure it reverts only that island and marks its targets done, so they are visible.
     - The early failsafe in `MotionScript` reveals any animated element that is not inside a ready island. It still removes `data-motion` when no island started.
   - Unchanged: successful islands, the parallax, reduced motion and the no-JS path.
2. **No visible keyboard focus on the header search field.** `focus:outline-none` plus `focus-visible:outline-2` produced `outline-style: none` in Tailwind v4. Added `focus-visible:outline-solid`.
3. **Indexing covered only HTML.** Added `src/app/robots.ts` (`Disallow: /`) and an `X-Robots-Tag: noindex, nofollow` header on every response, including the CSV/XLSX fixtures. The root `robots: { index: false, follow: false }` metadata is kept. None of this is access control.
4. **Import save errors were not announced.** The import write error now has `role="alert"`.

The functional audit found no other release-blocking regressions.

## Validation (commands actually run, production build, this container)

- `pnpm lint`: clean. `pnpm typecheck`: clean. `pnpm build`: OK.
- **Tests**: `pnpm test:e2e` with `BASE_URL` against `pnpm start` gives **100 passed, 2 skipped** (the desktop-only measurements, skipped on mobile).
  - The previous 87 tests still pass.
  - 13 new tests:
    - **Motion**, 3 tests × 2 projects:
      - One island throws during setup while the others succeed. The failed island's content is visible at once, the hero still finishes its entrance, and below-the-fold reveals still wait for scroll.
      - Animated content outside any ready island is revealed by the failsafe.
      - Client navigation back to the home leaves nothing hidden.
    - **Import safety**:
      - A stale preview is refused after another tab changed the catalogue.
      - A `setItem` quota failure leaves the catalogue unchanged, and retrying works.
      - Storefront pagination after a 3,000-row import (desktop only).
    - **Admin**: add and remove variants and archive/restore, reflected in the storefront.
- **Audit coverage**: storefront, commerce, administration and import items from section 6 are each covered by an automated test (RFC-002 to RFC-005 suites) or by the sweeps below.
- **Width sweep**: 320, 375, 390, 768, 1024 and 1440 px over 19 storefront and admin routes plus the invalid-import preview, with an overlay, an order and a cart loaded. **0 horizontal overflows and 0 console or hydration errors or warnings.**
- **Keyboard**: about 190 Tab presses over 8 storefront and admin routes.
  - Every focused control shows a visible indicator once fix 2 is in. Product card links show the outline on the card itself (by design).
  - The reset `<dialog>` opens with focus inside, closes with Esc and returns focus to its button.
- **Touch**: the `mobile` project runs every e2e flow with a touch-enabled Pixel 7 profile at 375 px.
- **Reduced motion and no-JS**: the existing tests pass unchanged.

## Performance (home, local lab measurement, not field Core Web Vitals)

Method:
- Same script and conditions as RFC-003.1: Chromium 1243, production `next start` on localhost, median of 5 cold runs, scroll through the page included for CLS.
- Mobile is 375 px with 4× CPU throttling.
- JS is the sum of script Resource Timing entries.
- The RFC-003.1 commit (`5d6dd62`) was rebuilt in a temporary worktree and measured in the same session.

| Metric | RFC-003.1 desktop | RFC-005 desktop | RFC-003.1 mobile | RFC-005 mobile |
| --- | --- | --- | --- | --- |
| LCP | 148 ms | 128–132 ms | 240 ms | 244–312 ms |
| CLS (with scroll) | 0 | 0 | 0 | 0 |
| Long-task time over 50 ms | 0 ms | 0 ms | 203 ms | 283–319 ms |
| JS transferred | 222 KB (11 files) | 251 KB (14 files) | same | same |
| JS decoded | 682 KB | 764 KB | same | same |

Ranges are two separate 5-run medians.
- **JS**: +29 KB transferred. This comes from RFC-003 (cart, order domain) and RFC-004 (catalogue store, which ships the seed to the client so the storefront can apply local changes).
- **Mobile long tasks**: about +80–115 ms under 4× throttling. The likely cause is that extra hydration and seed parsing, but it was not profiled.
- **LCP and CLS**: unchanged within run-to-run noise.

No code-splitting work was done, to avoid scope creep. It is noted below.

## Demo safety review

- **Illustrative and simulated**:
  - The storefront notice bar says prices and stock are illustrative.
  - The checkout uses a fictional customer with no data fields. Payment is labelled simulated and makes no external request.
  - Orders say "sin cobro".
- **Data and secrets**:
  - No personal or payment data is requested or stored. There are no SDKs and no third-party hosts; fonts are self-hosted.
  - Secret scan: no `.env`, keys, tokens or credentials in tracked files or in any commit (`git log -p` scan). Commit authors are `Claude <noreply@anthropic.com>`.
- **Business content**: business data is unchanged. Unknown values are `null` and shown as "A confirmar".
- **Images**: temporary SVG illustrations with visible labels; there are no manufacturer photos. `docs/assets/manifest.md` is still accurate.
- **Admin**: labelled "de acceso público y sin usuarios: no es un panel seguro" on every screen. There is no fake authentication.
- **Indexing**: meta `noindex, nofollow`, `robots.txt` disallow, and the `X-Robots-Tag` header.
- **Recommendation**: these directives are not access control. If the demo is deployed, enable Vercel Deployment Protection (Vercel Authentication or password) when the plan allows it. Otherwise the deployment is public. All data and operations stay fictional and browser-local, which was verified in the tests above.

## GitHub

- **Preflight**:
  - Branch: `master`, renamed to `main`.
  - No previous remote. `origin` added as `https://github.com/Juanjix/panelli-instrumentos-musicales.git`, with no token in the URL.
  - The remote is empty: no refs, default branch `main`.
  - **The repository is public.** Visibility was not changed.
  - `.gitignore` already excludes `node_modules`, `.next`, `.env*`, `.vercel`, Playwright output, `*.tsbuildinfo` and `next-env.d.ts`.
- **Push**: attempted for the validated history. It was **refused**: this session can read the repository but has no write access, because the Claude GitHub App is not installed or linked for it. Nothing was pushed. See owner actions.

## Vercel

- **Prepared**:
  - Next.js defaults, no `vercel.json` needed.
  - `engines.node: "22.x"` and `.nvmrc` (22).
  - `packageManager: pnpm@10.28.0`, so Vercel uses the pinned pnpm with the lockfile.
  - No environment variables or external services are required.
- **Clean install and build**: verified from a fresh clone with `pnpm install --frozen-lockfile` and `pnpm build` (Node 22).
- **Deploy**: not attempted. There is no Vercel CLI, token or project link in this environment, so the deployment is **blocked** and no URL exists. The published smoke test (section 12) is still pending; every result above is local.

## Evidence (`docs/evidence/rfc-005/`)

- Screenshots:
  - `01-home-desktop`, `02-home-movil`, `03-catalogo`, `04-ficha-variante`, `05-carrito`, `06-checkout`, `07-confirmacion`.
  - `08-admin-resumen`, `09-editor`, `10-importar-vista-previa`, `11-producto-importado-en-tienda`.
- Recording `demo-completa.mp4` (30 s, 1280×800): home → product → simulated purchase → order in admin → CSV import → storefront with imported products.

## Owner actions

1. **Grant push access**: install the Claude GitHub App on the repository (https://github.com/apps/claude/installations/select_target), or push yourself from a copy of this repository:
   ```bash
   git clone panelli-commerce.bundle panelli && cd panelli
   git remote add origin https://github.com/Juanjix/panelli-instrumentos-musicales.git
   git push -u origin main
   ```
2. **Deploy on Vercel**:
   - Import the GitHub repository in Vercel (Framework: Next.js; defaults for install and build).
   - Choose Node.js 22 in Project Settings → General if it is not picked up automatically.
   - No environment variables are needed.
   - Recommended: Deployment Protection on.
3. After the deploy, run the published smoke test of section 12 (or ask Claude to do it with the URL).

## Remaining limitations

- Everything is browser-local: other visitors, browsers and devices see the seed.
- The admin is public with no authentication.
- Orders do not deduct stock.
- An unknown product slug returns 200 with a client-rendered not-found page.
- Illustrations are temporary.
- localStorage capacity bounds imports (about 3× the 3,000-row fixture).
- Not done, to keep scope: code-splitting the client seed and catalogue store (+29 KB JS since RFC-003.1); sorting "Recién llegados" by date.
