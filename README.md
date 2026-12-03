# PANELLI · demo comercial

Storefront de demostración para una tienda de instrumentos de Bahía Blanca. Nombre provisorio, configurable en `src/config/site.ts`.

**Precios, stock y pedidos son ilustrativos. No hay base de datos, pagos ni autenticación.**

La administración de demostración está en `/admin`. Es pública y no es un panel seguro. Los cambios (productos, precios, stock, importaciones) se guardan solo en el navegador de quien los hace y se ven en la tienda de ese mismo navegador. «Restablecer datos de demostración» vuelve al catálogo original.

## Demo

- Guía para presentarla: [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md).
- Repositorio: https://github.com/Juanjix/panelli-instrumentos-musicales
- Deploy: Vercel con la configuración por defecto de Next.js, Node 22 y pnpm fijado en `packageManager`. No necesita variables de entorno. Se recomienda activar Deployment Protection.
- El sitio pide no ser indexado (metadata, `robots.txt` y encabezado `X-Robots-Tag`). Eso no restringe el acceso.

## Desarrollo

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build && pnpm start
pnpm lint
pnpm typecheck
pnpm test:e2e     # Playwright contra el build de producción
pnpm assets:manifest
pnpm fixtures:import   # regenera las planillas de ejemplo de /admin/importar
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
- `src/repositories/orders.ts`: contrato `OrderRepository` (pedidos de demo en el navegador, leídos también por la administración).
- `src/app/(tienda)/` y `src/app/admin/`: rutas de la tienda y de la administración, cada una con su layout.
- `src/domain/catalog.ts`, `src/stores/catalog-store.ts`: catálogo efectivo (semilla + cambios locales validados).
- `src/domain/import.ts`, `src/lib/spreadsheet.ts`: importación CSV/XLSX (esquema, validación, vista previa).
- `public/demo/importacion/`: planillas de ejemplo con datos ficticios.
- `src/config/commerce.ts`: métodos de entrega y pago simulados, costos ilustrativos.
- `src/components/`: layout (header, mega menú, nav móvil), catálogo, ficha, portada, media.
- `CLAUDE.md`: convenciones del proyecto para trabajar con Claude.
- `docs/`: RFCs, exploración de dirección de arte, manifiesto de assets y evidencia.
