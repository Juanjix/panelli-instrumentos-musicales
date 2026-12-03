# RFC-004 · Administración de demostración

Status: implemented; waiting for approval. Base: `7eac978` (RFC-003). RFC-005 not started.

A public demo admin at `/admin`. It edits a browser-local copy of the catalogue that the storefront uses immediately in the same browser. There is no auth, server state, database or upload: it is labelled on every screen as "de acceso público y sin usuarios: no es un panel seguro".

## What was implemented

- **Route groups**
  - Storefront pages moved to `src/app/(tienda)/` with their own layout (`StorefrontShell`: skip link, notice bar, header, footer).
  - The admin lives in `src/app/admin/` with its own layout (`AdminShell`).
  - The root layout keeps only `<html>/<body>`, `MotionScript` and `CartHydrator`. Public URLs are unchanged; there is no nested `<html>`.
- **Admin routes**
  - `/admin`: summary, recent orders, inventory alerts and quick links.
  - `/admin/productos`, `/admin/productos/nuevo`, `/admin/productos/[id]`.
  - `/admin/inventario`, `/admin/pedidos`, `/admin/pedidos/[id]`, `/admin/importar`.
  - Every admin page is `noindex`. "Ver tienda" is always in the header.
- **Summary**
  - Metrics: published products, sellable SKUs, low-stock SKUs (≤ 2), out-of-stock SKUs, demo orders, and simulated order value ("No es facturación real").
  - Each metric links to its filtered list. There is an empty state when there are no orders.
- **Products**
  - Table with image, name, SKU, brand, category, price, stock, publication and actions.
  - Search, filters (category, brand, stock level, publication), sort, 50 per page.
  - Below 1024 px the table becomes a list.
  - Archive and restore replace delete. Archived products leave the storefront and cannot be bought; existing orders keep their snapshot.
- **Editor**
  - Fields: name, model, brand, category and subcategory (dependent), description, web slug, publication (published / draft / archived), featured, new arrival.
  - Simple SKU, price and stock, or variants (label, SKU, price, stock, swatch), with add and remove.
  - New products get a temporary illustration (type and colour chosen in the form).
  - Validation: required fields, taxonomy, whole positive prices, integer stock ≥ 0, SKU and slug uniqueness across the effective catalogue, and SKU uniqueness between variants.
  - Specs and existing photos are kept but not edited (no invented specs).
- **Inventory**
  - One row per sellable SKU, with direct price and stock inputs.
  - Pending changes are validated before "Guardar cambios (N)". Low / out-of-stock filters are reachable by URL (`?stock=low|out`).
  - Bulk stock set for the selected SKUs.
  - For products with variants, the parent price is always the lowest variant price and the parent stock is the sum of variant stock.
  - The page states that the demo does not reserve or deduct stock when an order is placed.
- **Orders**
  - Read through `getOrderRepository()` (`OrderRepository` from RFC-003).
  - List with id, date, units, simulated total, delivery, payment and status, with search and delivery/payment filters.
  - Detail shows the stored snapshot: lines with historical prices, totals, delivery and payment labels.
  - `isDemoOrder()` is now strict:
    - Id format and ISO-UTC timestamp.
    - Delivery and payment enums, payment status `simulado-sin-cobro`, `customer.fictional === true`.
    - Non-empty lines with positive quantities, whole non-negative amounts, `subtotal = unitPrice × quantity`.
    - Units, subtotal and total are consistent.
    - Corrupt entries are ignored.
- **Import** (`/admin/importar`): see [Import](#import).
- **Reset**
  - "Restablecer datos de demostración" in the admin header, with a confirmation dialog.
  - Removes only `panelli:catalog`, `panelli:demo-orders` and `panelli:cart`, never `localStorage.clear()`. A toast confirms the result.

## Sync architecture

- **Seed**: `src/data/mock/products.ts` is immutable and is still what the server renders.
- **Overlay**: localStorage `panelli:catalog` = `{ version: 1, updatedAt, products: Product[] }`. It holds full records of edited or created products only.
- **Effective catalogue**:
  - `mergeCatalog(seed, overlay)`, where overlay records replace seed records by id and new ones are appended.
  - Derived values: `all`, `published` and a SKU index built from published products only.
  - Store: `src/stores/catalog-store.ts`. Hook: `useEffectiveCatalog()`.
- **Validation on read**: `sanitizeOverlay` runs every stored record through `parseStoredProduct` and checks taxonomy, images, variants, integers, and slug/SKU uniqueness against the seed in linear time. Invalid records are dropped and the summary shows how many.
- **Atomic writes**:
  - `commit()` sanitizes the new overlay. If any record would be dropped, the whole commit is refused.
  - Then one `setItem` runs inside `try/catch`. On a quota or access error, nothing changes in memory and the user sees an error.
  - Every successful write bumps `revision`. The import compares it before applying, so a stale preview is never written.
- **Hydration-safe storefront**:
  - Server Components never touch localStorage.
  - Client islands (`EffectiveCatalogResults`, `EffectiveCount`, `EffectiveProductList`, `EffectiveProductExperience`) render the server markup unchanged until the store has hydrated and the overlay is non-empty. Only then do they recompute with the same pure functions (`runCatalogQuery`, `collectionProducts`), so there is no hydration mismatch.
  - With no local changes the storefront is byte-for-byte the RFC-003 output.
- **Storefront surfaces using the effective catalogue**: catalogue listing and search, category pages, collection pages, home rails, home counts (hero facts, category index, "Ver los N"), product detail, cart pricing and stock, and checkout revalidation and confirmation.
- **Locally created products**:
  - `/productos/[slug]` keeps static params for the seed.
  - An unknown slug renders `LocalProductPage`, which waits for hydration and then shows the local product (with the note "Solo existe en este navegador") or the regular not-found content.
- **Pagination**: the catalogue now paginates at 48 per page (`?pagina=`), so a 3,000-product import stays usable. The seed fits in one page, so nothing changes visually for it.
- **Cross-tab sync**: `CartHydrator` listens to `storage` events for both keys, including `key === null` (clear), and re-hydrates.

## Import

- **Formats**:
  - CSV (UTF-8 or Windows-1252, delimiter detected among `,` `;` and tab) and XLSX.
  - Detected by content, not by extension: a ZIP signature means XLSX; an OLE signature means legacy `.xls` and is rejected with a message; anything else is text.
  - Formulas are not evaluated (the stored value is read) and macros are never read. Everything runs in the browser.
- **Limits**: 5 MB and 5,000 data rows.
- **Schema** (download the template from the page):
  - Columns: `sku, nombre, marca, categoria, subcategoria, modelo, precio, stock, descripcion, publicado, destacado, novedad`.
  - Headers are case- and accent-insensitive. Unknown columns are a file error.
- **Identity**: the sellable SKU is the upsert key.
  - **Existing simple product**: provided fields update price, stock, name, description and flags. Brand, category, subcategory and model must match if present; a change is an error.
  - **Existing variant SKU**: only price and stock change. A parent SKU of a product with variants is rejected.
  - **New SKU**:
    - Every required column is needed.
    - It creates a simple product with a stable id (`loc-<sku>`), a unique slug from brand and model, and a temporary illustration.
    - When the description is missing it is set to "Descripción a confirmar.".
    - It is published unless `publicado = no`.
    - Import never creates variant hierarchies.
- **Numbers**: price and stock must be digits only. Values like `12.500,50`, `$ 1.000`, `1e5` or `abc` are rejected as ambiguous.
- **Pipeline**:
  - parse → normalize → validate → detect duplicate SKUs (every occurrence is invalid) → classify each row as new, update, unchanged or invalid.
  - The preview shows row numbers, before → after price and stock, changed fields and errors, with summary tabs as filters and 50 rows per page.
  - The preview writes nothing.
- **Apply**:
  - Blocked while any row is invalid.
  - One atomic `commit()`, a double-click guard, a revision check, and a clear message if the browser refuses the write.
  - Re-importing the same file classifies every row as unchanged and nothing is applied, so import is idempotent.
- **Fixtures**: `public/demo/importacion/`, generated by `pnpm fixtures:import`. All new products use the fictional brand "Marca Demo" and `DEMO-` SKUs.

| File | Content |
| --- | --- |
| `plantilla-importacion.csv` | Header only |
| `ejemplo-valido.csv` / `.xlsx` | 4 new, 3 updates (simple and variant SKU), 1 unchanged |
| `ejemplo-invalido.csv` | Duplicate SKU, `12.500,50`, `abc`, negative stock, unknown brand, missing price, wrong subcategory, plus one valid row |
| `catalogo-3000.csv` / `.xlsx` | 3,000 new products |

### Measured capacity (Chromium, production build, this container)

| Step | 3,000 rows |
| --- | --- |
| Domain analysis only (`analyzeImport`, Node) | 54 ms |
| CSV: file read + parse + analysis + preview render | 214–292 ms |
| Confirm (sanitize + `setItem`) | 74–100 ms |
| Storefront search over 3,029 products after import | 273–303 ms (navigation included) |
| XLSX of the same 3,000 rows (re-import, all unchanged) | 409–461 ms |
| Stored overlay | ≈ 1,679 K characters |

Browsers typically allow about 5 M characters per origin in localStorage, so the 3,000-product overlay uses about a third of it. A larger catalogue would need IndexedDB or a server (RFC-005+). A failed write is reported and leaves the catalogue unchanged.

## Dependencies

All are pinned to exact versions.

- `papaparse` 5.7.1: CSV parsing.
- `read-excel-file` 9.3.20: XLSX reading in the browser.
- `@types/papaparse` 5.5.2: dev dependency.
- `write-excel-file` 4.1.1: dev dependency, used only by the fixtures script.

No XLSX parser was written by hand.

## Files

- **Routes**:
  - `src/app/(tienda)/**` (moved with `git mv`), `src/app/(tienda)/layout.tsx`, `src/app/(tienda)/not-found.tsx`.
  - `src/app/admin/**`.
- **Domain**:
  - `src/domain/catalog.ts`: overlay merge, validation, editing helpers and inventory rules.
  - `src/domain/import.ts`: import schema and plan.
  - `src/domain/order.ts`: strict `isDemoOrder`.
- **Stores**: `src/stores/catalog-store.ts`, `src/stores/use-effective-catalog.ts`, `src/stores/orders-store.ts`.
- **Lib**: `src/lib/spreadsheet.ts` (local file reading), `src/lib/collections.ts`.
- **Components**:
  - `src/components/admin/*`.
  - Storefront islands: `catalog/effective-*.tsx`, `catalog/catalog-results-view.tsx`, `product/effective-product.tsx`, `product/product-specs.tsx`, `layout/storefront-shell.tsx`, `layout/not-found-content.tsx`.
- **Fixtures**: `scripts/import-fixtures.mts` and `public/demo/importacion/*`.
- **Tests**: `tests/domain/admin.spec.ts` and `tests/e2e/admin.spec.ts`.

## Validation (commands actually run)

- `pnpm lint`: clean.
- `pnpm typecheck`: clean.
- `pnpm build`: OK. Admin pages are static shells; `/admin/productos/[id]` and `/admin/pedidos/[id]` are partial prerenders that resolve on the client.
- `pnpm test:e2e` against `pnpm start`: **87 passed, 1 skipped** (the 3,000-row measurement is skipped on mobile).
  - These are the 49 RFC-001…003 tests, unchanged, plus 38 new ones: 13 domain tests, 13 e2e tests on desktop and 12 on mobile.
  - Required scenarios, each covered at domain or e2e level:
    - Product creation, then storefront search, detail, refresh and add to cart.
    - Price and stock change reflected in the storefront and the cart.
    - Sync after refresh and across tabs.
    - Local product detail, and unknown slug → not found.
    - Archived product: not listed, not purchasable, checkout blocked.
    - Cart revalidation when stock drops to 0.
    - Storefront order → admin search and detail.
    - Historical price kept after a price change.
    - CSV import, XLSX import, invalid and duplicate rejection.
    - Preview without mutation, idempotent re-import.
    - Corrupt catalogue and orders in storage.
    - Reset that keeps other apps' keys.
    - 3,000-row timing and storage.
- **Width sweep** at 320, 375, 768, 1024 and 1440 px over 19 storefront and admin routes plus the invalid import preview, with a local overlay, an order and a cart loaded: **0 horizontal overflows and 0 console errors or warnings**. The first pass found 3 admin overflows (grid min-width, the product table at 768 and the schema table at 320); they are fixed.

## Evidence (`docs/evidence/rfc-004/`)

- Screenshots:
  - `01-resumen`, `02-productos`, `03-editor-variantes`, `03b-editor-producto-local`, `04-inventario-stock-bajo`, `05-pedidos`, `06-pedido-detalle`.
  - `07-importar-carga`, `08-importar-vista-previa-valida`, `09-importar-vista-previa-invalida`, `10-importar-confirmacion`, `11-tienda-producto-importado`.
  - Mobile at 375 px: `12-movil-resumen`, `13-movil-productos`, `14-movil-inventario`, `15-movil-importar-errores`.
- Recording `flujo-compra-pedido-importacion-tienda.mp4` (23 s, 1280×800): purchase → order in the admin summary and detail → valid CSV preview and confirm → new arrivals, search and the imported product page in the storefront.

## Limitations

- Everything is browser-local: changes and orders exist only in that browser and profile, and other visitors see the seed. There is no server persistence, no multi-user use and no audit trail.
- The admin is public and has no authentication. It is clearly labelled and must not be presented as secure.
- Placing an order does not reserve or deduct stock (stated in the UI).
- An unknown product slug returns HTTP 200 with a client-rendered "No encontramos esta página." This is because local products can only be known in the browser. Seed products are still static.
- Products created in the admin or by import use temporary illustrations. Photos and specs are not editable here.
- "Recién llegados" keeps catalogue order (seed first, local products after); it does not sort by date. The behaviour is unchanged from RFC-002.
- localStorage capacity bounds the overlay (see measurements).
- There is still no GitHub repository; work is committed locally.

## Noted for RFC-005

- The global `motionReady` flag (`html[data-motion-ready]`) can block recovery when only some animation islands initialize (carried over from RFC-003).
- Move the overlay to IndexedDB or a real backend if catalogues beyond about 5,000 products are expected. Add server-side 404s once products live on a server.
- Optional: stock deduction or reservation on order, and an import history.
