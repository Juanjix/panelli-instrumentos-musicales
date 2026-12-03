# RFC-002 · Storefront Taller — informe de cierre

Estado: **implementado, esperando aprobación para RFC-003** · 3 de diciembre de 2026

## Implementado
- Next.js 16.5 (App Router, Cache Components), React 19.3, TypeScript 5.9.3 estricto (`noUncheckedIndexedAccess`), Tailwind CSS 4, Lucide. Zustand y Motion no se instalaron: en esta etapa no hacen falta (el carrito llega en RFC-003; las transiciones son CSS).
- Tokens Taller en `globals.css` (`@theme`), con los ajustes de contraste del RFC-001. Newsreader + IBM Plex autoalojadas (OFL).
- `src/config/site.ts`: datos del comercio centralizados; todo lo desconocido es `null` y se muestra «A confirmar».
- 26 productos tipados en 8 categorías y 14 marcas de demostración; specs solo verificadas, resto «Dato no disponible»; variantes con SKU, precio, stock e imágenes propias (Stratocaster y Les Paul). Conteos derivados de los datos.
- Repositorio `CatalogRepository` asíncrono + implementación mock; búsqueda, facetas y orden en funciones puras.
- Colecciones por reglas (`flag`, `manual`, `priceAtLeast`, `categories`), independientes de las categorías; solo se muestran con ≥ 2 productos.
- Portada definida como datos (`homeBlocks`): hero, índice numerado, rails de colección, campañas split (ivory/ink), spotlight, índice de colecciones, marcas y local.
- Header con búsqueda visible, mega menú (tipo, marcas, colecciones, destacado; Escape, foco, click afuera) y navegación móvil jerárquica en `<dialog>` con «Volver».
- Catálogo con búsqueda, categoría, marca, precio, disponibilidad, orden, conteos dinámicos, filtros activos removibles, limpiar, estado vacío, drawer móvil; estado en la URL.
- Ficha: breadcrumb, galería con miniaturas y ampliación accesible, variantes, precio, stock, cantidad, características, relacionados. «Agregar al carrito» está deshabilitado con aviso explícito (punto de integración `onAddToCart` listo para RFC-003); sin stock no hay acción de compra.

## Rutas
`/` · `/productos` · `/categorias/[categoria]` · `/colecciones/[coleccion]` · `/productos/[slug]` · `/local` · `/carrito` (aviso de próxima etapa)

## Validación
- `pnpm lint`: sin errores · `tsc --noEmit`: sin errores · `pnpm build`: OK (51 páginas, catálogo con Partial Prerendering).
- Playwright: 16/16 (escritorio 1440 y móvil 375): portada, búsqueda y estado vacío, filtros y orden por URL, las 26 fichas, sin stock sin compra, variantes y ampliación, mega menú por teclado y menú móvil, todos los links internos de la portada con 200.
- Sin overflow horizontal ni errores de consola en 320, 375, 390, 768, 1024 y 1440 px (portada, catálogo, categoría, ficha).
- Evidencia: `docs/evidence/rfc-002/`.

## Limitaciones
- **Sin fotografía.** Los bancos de imágenes están bloqueados en el entorno de desarrollo; todas las imágenes son ilustraciones propias rotuladas. Ver `docs/assets/manifest.md`.
- Repositorio de GitHub no creado: esta sesión no puede crear repos. El historial local está listo para hacer push.
- Precios ARS de referencia, no del local.
