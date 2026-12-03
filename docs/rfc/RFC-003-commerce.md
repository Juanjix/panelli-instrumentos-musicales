# RFC-003 · Experiencia de compra simulada

Status: implemented; waiting for approval. Base: `5d6dd62` (RFC-003.1). RFC-004 not started.

Flow: ficha → variante → carrito → checkout → confirmación. Everything is simulated, there is no charge, and orders stay in the browser.

## What was implemented

- **Persistent cart**
  - Built with Zustand + `persist`.
  - Uses localStorage key `panelli:cart`, version 1, and saves only `{sku, productId, variantId?, quantity}`.
  - Hydration is manual (`skipHydration` + `CartHydrator`): the server render and the first client render match.
  - Tabs stay in sync through the `storage` event.
- **Domain separated from React** (`src/domain/cart.ts`)
  - Operations: add, increment, decrement, set quantity, remove, units, line subtotals, subtotal.
  - Validates positive integers, unknown SKUs, out of stock, and cumulative stock against what is already in the cart.
  - Sanitizes persisted data: anything invalid is dropped without throwing.
  - Amounts are whole ARS.
- **Identity by SKU**
  - Products with variants sell only their variant SKUs.
  - The same SKU merges into one line; different variants stay as separate lines.
  - Price, name and stock are always resolved from `getCatalog().getSkuIndex()`. The stored cart is not authoritative.
- **Product page (ficha)**
  - "Agregar al carrito" is enabled, using the selected variant and quantity.
  - The stepper is capped at stock minus what is already in the cart.
  - Success and error messages go to a `role="status"` region, with a "Ver carrito" link.
  - Without stock there is no purchase action.
- **Header**: counter of total units, with an accessible name ("Carrito, 3 unidades"). Same component on desktop and mobile, and it is correct after a refresh.
- **`/carrito`**
  - Each line shows image, brand, model, variant, SKU, unit price, quantity controls, subtotal and "Quitar".
  - Summary shows the subtotal, plus "Seguir comprando" and "Ir al checkout".
  - Handled states: empty (with a link back to the catalog), unavailable product, no stock, and quantity above stock (with an "Ajustar a N" fix). Checkout is blocked while any line has an issue.
- **`/checkout`**
  - Fictional customer ("Cliente de demostración"). There are no data fields: the only inputs are the delivery and payment radios.
  - Delivery: "Retiro en el local" (no cost) or "Envío a domicilio (simulado)" with an illustrative cost of $ 18.000, set in `src/config/commerce.ts`. No delivery times or policies are promised.
  - Payment: "Mercado Pago (simulado)" or "Transferencia bancaria (simulada)". No SDKs, redirects or bank details.
  - Summary shows lines, quantities, subtotal, shipping, total, and the selected delivery and payment methods.
  - "Confirmar pedido de demostración" revalidates the cart against the catalog before creating the order.
  - Empty checkout is blocked. Double submits are prevented with a synchronous guard plus an idempotency key per checkout.
- **Demo orders**
  - `src/domain/order.ts` builds a versioned snapshot with: id `DEMO-AAMMDD-XXXXXX`, date, lines (name, variant, SKU, quantity, unit price, subtotal), subtotal, shipping, total, delivery, payment, `status: "demo"`, `payment.status: "simulado-sin-cobro"` and a fictional customer.
  - `src/repositories/orders.ts` defines the `OrderRepository` contract (`create`, idempotent per `checkoutKey`; `get`; `list`) with a localStorage implementation (`panelli:demo-orders`, version 1, at most 50 orders). RFC-004 should read storefront orders from here.
  - The cart is cleared only after the order is saved. If saving fails, the cart is left intact and an error is shown.
- **`/checkout/confirmacion?pedido=…`**
  - Read-only: it never creates orders, so a refresh cannot duplicate one.
  - States plainly that this is a simulation with no charge.
  - Shows an explicit message for an invalid or missing reference.

## Required technical adjustments

- TypeScript is pinned exactly to `5.9.3`, and the lockfile is updated.
- Variant swatches no longer depend on images. A new `ProductVariant.appearance` field (`swatch`, `swatchAccent`) drives them; the illustration palettes remain only for the art.
- A root `CLAUDE.md` holds the durable conventions and points to the existing docs.
- Motion is unchanged. The commerce UI has no animation.

## Dependencies

- `zustand` 5.1.0 (exact). No other dependency was added or upgraded.

## Files

- **New:**
  - `src/domain/cart.ts`, `src/domain/order.ts`
  - `src/repositories/orders.ts`
  - `src/stores/cart-store.ts`
  - `src/config/commerce.ts`
  - `src/components/commerce/{cart-hydrator,cart-link,cart-view,checkout-view,order-confirmation}.tsx`
  - `src/app/checkout/page.tsx`, `src/app/checkout/confirmacion/page.tsx`
  - `tests/domain/commerce.spec.ts`, `tests/e2e/commerce.spec.ts`
  - `CLAUDE.md`
- **Modified:**
  - `src/app/carrito/page.tsx` and `src/app/layout.tsx`
  - `src/components/product/product-experience.tsx` and `src/components/layout/site-header.tsx`
  - `src/domain/types.ts` and `src/data/mock/products.ts`
  - `src/repositories/{types,mock}.ts`
  - `playwright.config.ts`, `package.json`, `pnpm-lock.yaml` and `README.md`

## Validation (commands actually run)

- `pnpm lint`: OK.
- `pnpm typecheck`: OK.
- `pnpm build`: OK.
- `pnpm test:e2e` (with `BASE_URL` and the local Chromium): **49 passed**.
  - The 24 previous tests, unchanged.
  - 9 domain tests (`domain` project, no browser): merging, variants, cumulative stock, invalid data, totals, quote, idempotent repository, corrupted storage.
  - 16 e2e tests (8 × desktop/mobile):
    - adding to the cart and persistence after refresh;
    - stock limit and variants without stock;
    - cart controls and totals;
    - empty cart and blocked checkout;
    - invalid persisted data;
    - full checkout (a double click creates 1 order, the cart is emptied, a refresh does not duplicate);
    - invalid order reference;
    - commerce actions do not replay the home animations.
- Widths 320, 375, 390, 768, 1024 and 1440 across 9 routes (including cart, checkout and confirmation, with a loaded cart): no horizontal overflow and no console or hydration errors.

## Evidence (`docs/evidence/rfc-003/`)

- `pdp-compra-habilitada-desktop.png`, `pdp-agregado-desktop.png`, `pdp-agregado-mobile.png`
- `carrito-vacio-desktop.png`, `carrito-desktop.png`, `carrito-mobile.png`
- `checkout-desktop.png`, `checkout-mobile.png`
- `confirmacion-desktop.png`, `confirmacion-mobile.png`
- `flujo-compra-desktop.mp4`: the full flow, recorded with a Chromium screencast and ffmpeg.

## Limitations

- **No quick-cart drawer.** The mandatory flow was prioritized; after adding, the product page offers "Ver carrito".
- **Static SKU index.** `/carrito` and `/checkout` are prerendered, and the SKU index is embedded at build time. With mock data this is enough. With a real backend, those pages should become dynamic, or revalidate through a server action.
- **Orders are per browser.** They live only in that browser's localStorage. The admin in RFC-004 will see them if it runs in the same browser; otherwise the repository needs to be swapped for a backend implementation.
- **Stock is not reserved.** Creating an order does not reduce stock.
- **Images** are still temporary illustrations.
- **No GitHub repository**; the commit is local only.

## Noted for RFC-005

- The global `motionReady` flag (`html[data-motion-ready]`) can block recovery when only some of the animation islands initialize. The failsafe removes `data-motion` only if no island set the flag. This mechanism was not changed here, to keep the scope.
