# PANELLI · demo comercial

Storefront de demostración para una tienda de instrumentos de Bahía Blanca. Nombre provisorio, configurable en `src/config/site.ts`.

**Precios, stock y pedidos son ilustrativos. No hay base de datos, pagos ni autenticación.**

## Desarrollo

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build && pnpm start
pnpm lint
pnpm typecheck
pnpm test:e2e     # Playwright contra el build de producción
pnpm assets:manifest
```

Si el CDN de Playwright no está disponible, `PW_CHROMIUM_PATH=/ruta/a/chrome pnpm test:e2e`.

## Estructura

- `src/config/site.ts`: todos los datos del comercio (los `null` se muestran «a confirmar»).
- `src/domain/types.ts`: tipos del dominio.
- `src/data/mock/`: catálogo, taxonomía, colecciones y bloques de la portada.
- `src/repositories/`: contrato `CatalogRepository` e implementación mock. Punto único de reemplazo: `getCatalog()`.
- `src/lib/catalog.ts`: búsqueda, filtros, facetas y orden (puros, en el servidor; estado en la URL).
- `src/domain/cart.ts`, `src/domain/order.ts`: carrito y pedidos de demostración (lógica pura, sin React).
- `src/stores/cart-store.ts`: estado del carrito (Zustand, persistido y versionado en localStorage).
- `src/repositories/orders.ts`: contrato `OrderRepository` (pedidos de demo en el navegador; lo leerá la administración de RFC-004).
- `src/config/commerce.ts`: métodos de entrega y pago simulados, costos ilustrativos.
- `src/components/`: layout (header, mega menú, nav móvil), catálogo, ficha, portada, media.
- `CLAUDE.md`: convenciones del proyecto para trabajar con Claude.
- `docs/`: RFCs, exploración de dirección de arte, manifiesto de assets y evidencia.
