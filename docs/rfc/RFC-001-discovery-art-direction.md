# RFC-001 · Discovery y dirección de arte

Estado: **propuesta, esperando aprobación** · Fecha: 3 de diciembre de 2026
Exploración visual: [`docs/design/directions.html`](../design/directions.html)

---

## 1. Estado del repositorio y del entorno

| Ítem | Resultado |
|---|---|
| Repositorio | **No hay repositorio conectado.** El workspace estaba vacío. Se creó un workspace local nuevo (`panelli/`, `git init`) solo con `docs/`. |
| Código existente | Ninguno. No hay `package.json`, configuración ni assets previos. |
| Node | v22.23.5 (Next 16 pide ≥ 20.9) |
| pnpm | 10.28.0 |
| git | 2.43.0 |
| Vercel | Sin proyecto ni cuenta vinculada en esta sesión. |
| Playwright | El navegador se instala, pero `cdn.playwright.dev` está bloqueado por el proxy de este entorno. Hay un Chromium preinstalado utilizable. |

Versiones estables vigentes en npm hoy:

| Paquete | Versión | Decisión |
|---|---|---|
| next | 16.5.0 | Usar `^16.5` |
| react / react-dom | 19.3.1 | Usar |
| tailwindcss + @tailwindcss/postcss | 4.3.5 | Usar (config CSS-first, sin `tailwind.config.js`) |
| zustand | 5.1.0 | Usar (`persist` para el carrito) |
| motion | 14.14.0 | Usar solo en 3 interacciones |
| lucide-react | 1.87.0 | Usar con imports individuales |
| @playwright/test | 1.65.2 | Usar (peer de Next ≥ 1.51.1) |
| typescript | **7.0.2 (latest)** / 5.9.3 | **Fijar 5.9.3.** TS 7 es el port nativo; no conviene arriesgar la demo de hoy con la integración de Next. |

**Restricciones detectadas:** sin repo remoto, sin Vercel, sin fotos del local, sin datos reales del negocio (dirección, horarios, marcas que trabaja). Nada de esto bloquea la demo; todo queda marcado como «a confirmar».

## 2. Arquitectura propuesta

Una sola app Next.js 16 (App Router), sin monorepo. Server Components por defecto; cliente solo donde hay interacción.

```
src/
  app/                      rutas (ver §3)
  config/site.ts            nombre de marca, textos legales demo, moneda, feature flags
  domain/                   tipos puros: Product, Category, Brand, Money, Order, StockMovement…
  data/mock/                fixtures tipados (productos, categorías, marcas, pedidos, assets)
  repositories/
    types.ts                interfaces: ProductRepository, OrderRepository, InventoryRepository
    mock/                   implementación en memoria sobre data/mock
    index.ts                getRepositories(): punto único de reemplazo (luego Supabase)
  lib/                      format (ARS es-AR), search/filter/sort puros, slug, seeded random
  stores/                   Zustand: cart (persist localStorage), admin-demo (persist, reseteable)
  components/               ver §4
  styles/globals.css        @theme de Tailwind v4 con los tokens de la dirección elegida
tests/e2e/                  Playwright
public/images/products/     assets propios u autorizados (ver §7)
```

Decisiones clave:

- **El nombre PANELLI vive solo en `src/config/site.ts`** (y en metadata derivada). Cambiarlo es una línea.
- **Las páginas nunca importan `data/mock`**: siempre llaman a `getRepositories()`. Al pasar a Supabase se cambia la implementación, no los componentes.
- **Repositorios asíncronos desde el día uno** (`Promise<…>`), aunque el mock sea síncrono, para que la firma no cambie con una base real.
- **Filtros, búsqueda y orden viven en la URL** (`searchParams`). Se resuelven en el servidor con funciones puras de `lib/catalog.ts`. Links compartibles, botón atrás correcto, sin estado duplicado.
- **Simulaciones del admin**: los cambios (alta, edición, stock, estado de pedido) se guardan en un store Zustand persistido sobre los datos base. Un botón «Restablecer demo» vuelve al estado inicial. Todo lleva el rótulo «Simulación».
- **Generación estática** de fichas y categorías (`generateStaticParams`) para que la demo vuele en Vercel.
- Sin dependencias extra: ni zod, ni librería de formularios, ni de tablas. Validación con TypeScript (`satisfies`) más un test de integridad de datos en Playwright.

## 3. Estructura de rutas

Rutas en español (de cara al cliente), código en inglés.

| Ruta | Tipo | Contenido |
|---|---|---|
| `/` | estática | Portada |
| `/productos` | dinámica por `searchParams` | Catálogo completo: `?q=&marca=&precio=min-max&stock=1&orden=` |
| `/categorias/[categoria]` | estática + params | Listado por categoría, mismos filtros |
| `/productos/[slug]` | estática | Ficha con galería, especificaciones, stock, agregar al carrito |
| `/carrito` | cliente | Carrito persistido |
| `/checkout` | cliente | Checkout simulado (sin datos personales: campos precargados de ejemplo, no editables o descartados) |
| `/checkout/confirmacion` | cliente | Pedido simulado con número demo |
| `/local` | estática | Información del local (datos «a confirmar») |
| `/admin` | grupo `(admin)` con layout propio | Dashboard comercial con datos demo |
| `/admin/productos` | | Tabla de productos, búsqueda y filtros |
| `/admin/productos/nuevo` · `/admin/productos/[id]` | | Alta y edición simuladas |
| `/admin/stock` | | Ajustes de stock simulados con historial |
| `/admin/pedidos` · `/admin/pedidos/[id]` | | Pedidos demo y cambio de estado |
| `/admin/importar` | | Vista previa de importación de catálogo (CSV de ejemplo, validación visible, sin escritura real) |

La búsqueda es `/productos?q=`; el buscador del header navega ahí. El admin no tiene login (no hay auth en la demo); se marca con una banda fija «Panel de demostración».

## 4. Arquitectura de componentes

```
components/
  ui/         Button, Link, Price, StockBadge, Rule, Field, Checkbox, Select, Dialog, Drawer
  layout/     DemoBanner, SiteHeader, MainNav, MobileNav, SearchBox, SiteFooter
  catalog/    ProductCard, ProductGrid, FilterPanel, ActiveFilters, SortControl, EmptyResults
  product/    Gallery, SpecTable, AddToCart, ProductMeta
  cart/       CartDrawer, CartLine, CartSummary
  checkout/   CheckoutSteps, SimulatedPaymentNotice
  home/       Hero, CategoryIndex, FeaturedProducts, StoreInfo
  admin/      AdminShell, KpiStrip, DataTable, ProductForm, StockAdjuster, OrderStatus, ImportPreview, DemoResetButton
```

Reglas:

- `ui/` no conoce el dominio. `catalog/`, `product/`, etc. reciben objetos del dominio por props, nunca leen repositorios.
- Las páginas (`app/`) son las únicas que llaman a repositorios y pasan datos hacia abajo.
- Islas de cliente acotadas: `AddToCart`, `CartDrawer`, `Gallery`, `FilterPanel` (escribe en la URL), `MobileNav` y los formularios del admin.
- Motion solo en `CartDrawer`, `Gallery` y el subrayado de navegación, con `useReducedMotion`.

## 5. Estrategia de datos mock tipados

```ts
type ARS = number & { readonly __brand: "ARS" };          // pesos enteros, sin centavos
type SpecValue = string | null;                            // null => «Dato no disponible»

interface Product {
  id: string; slug: string; sku: string;                   // sku «PNL-0001»
  brandId: string; categoryId: CategoryId;
  model: string; summary: string;
  price: ARS; compareAtPrice?: ARS;
  stock: number;                                           // nivel derivado: sin stock / últimas / en stock
  specs: { label: string; value: SpecValue }[];
  images: AssetRef[];                                      // ids del manifiesto, no URLs sueltas
  isDemo: true;                                            // precio y stock de demostración
  createdAt: string;
}
```

- Los fixtures usan `satisfies readonly Product[]` para validar en compilación sin perder los tipos literales.
- **Especificaciones:** solo se cargan las que podamos verificar contra la ficha del fabricante; el resto queda `null` y se muestra «Dato no disponible». No se inventan datos técnicos.
- **Pedidos y KPIs del dashboard:** se generan con un generador pseudoaleatorio con semilla fija (determinístico, mismo resultado en cada render y en los tests). Todo rotulado «Datos de demostración».
- **Precios:** valores ARS de referencia, marcados «Precio de demostración». El RFC-002 incluye un único lugar (`data/mock/prices.ts`) para ajustarlos rápido antes de la reunión.
- **Sin datos personales:** los pedidos demo usan nombres genéricos tipo «Cliente demo 014».

Catálogo propuesto (24 productos, modelos reales, precio y stock de demo):

| Categoría | Productos |
|---|---|
| Guitarras eléctricas (4) | Fender Player II Stratocaster · Gibson Les Paul Standard '50s · Squier Classic Vibe '50s Telecaster · Epiphone SG Standard |
| Guitarras acústicas (3) | Martin D-28 · Taylor 214ce · Yamaha FG800 |
| Bajos (3) | Fender Player II Precision Bass · Squier Classic Vibe '60s Jazz Bass · Ibanez SR300E |
| Amplificadores (3) | Fender Blues Junior IV · Boss Katana-50 Gen 3 · Vox AC15C1 |
| Pedales (4) | Boss DS-1 · Ibanez TS9 Tube Screamer · Electro-Harmonix Big Muff Pi · MXR Carbon Copy |
| Batería y percusión (3) | Pearl Export EXX · Roland TD-07KV · Zildjian A Custom Crash 18" |
| Audio (2) | Shure SM58 · Focusrite Scarlett 2i2 (4.ª gen.) |
| Accesorios (2) | Ernie Ball Regular Slinky 10-46 · Vic Firth American Classic 5A |

Conviene confirmar con el dueño qué marcas trabaja (y si hay marcas argentinas que quiera destacar) para cambiar 3 o 4 modelos antes de la reunión.

## 6. Tres direcciones de arte

Detalle visual completo, con portada, navegación, listado, tarjetas y móvil, en `docs/design/directions.html`.

### A · Taller (recomendada)
- **Idea:** catálogo editorial con criterio de luthier. El local como lugar donde los instrumentos se eligen de a uno.
- **Tipografía:** Newsreader (display y nombres de modelo, con itálica para acentos), IBM Plex Sans (interfaz), IBM Plex Mono (precios, stock, SKU, con cifras tabulares).
- **Color:** Paper #FAFAF7 de fondo, Ivory #EDEAE1 para fondos de foto, Ink #161614, Stone **#6B675E** (oscurecido: #77736A da 3,9:1 sobre Ivory), Copper #BD6240 para superficies y #A14F2E para texto chico (5,5:1).
- **Espaciado:** base 4 px; grilla de 12 columnas, margen 48 px; el contenido arranca en la columna 3 y la 1–2 lleva rótulos de sección (asimetría intencional).
- **Imagen:** producto completo, centrado, sobre Ivory parejo, sin sombra, 4:5. Detalle y ambiente del local en 3:2.
- **Jerarquía:** serif para lo que se recuerda, sans para lo que se usa, mono para lo que se compara.

### B · Backline
- **Idea:** escenario y sala de ensayo. Fondo oscuro, tipografía condensada a escala de afiche, rótulos de cinta, numeración tipo setlist.
- **Tipografía:** Archivo Condensed 800 (display), Archivo (texto), Martian Mono (rótulos).
- **Color:** Stage #121210, Panel #1C1B18, Ivory #EDEAE1, Amber #E08A5F (7,1:1 sobre Stage), Tape #E6DFCB.
- **Espaciado:** módulos pegados separados por líneas de 1 px; titulares de 150–200 px.
- **Imagen:** producto recortado sobre negro con luz cenital, más ambiente de shows locales con permiso.
- **Jerarquía:** el titular es la imagen; todo lo funcional en mono mayúscula.

### C · Mostrador
- **Idea:** el vendedor que sabe: todo se encuentra y se compara. Grilla suiza, búsqueda protagonista, facetas con conteos.
- **Tipografía:** Schibsted Grotesk en una sola familia, pesos 400/500/700, cifras tabulares.
- **Color:** blanco, Surface #F3F2EE, Ink #161614, Copper oscuro #A3461F para acciones (6,1:1), verde #2F5D3A solo para «en stock».
- **Espaciado:** margen 32 px, gutter 20 px, 4–5 columnas.
- **Imagen:** producto sobre fondo claro uniforme, estilo ficha. Tolera fotos de proveedor mezcladas.
- **Jerarquía:** por peso y tamaño dentro de una familia; el precio es el dato principal.

### Recomendación
**A · Taller, con la mecánica de catálogo de C.** Para un local establecido, la diferencia frente a Mercado Libre es el criterio, no la cantidad. Taller lo comunica y funciona igual para una Martin D-28 que para un juego de cuerdas. En listados, búsqueda y carrito tomamos de C las facetas con conteo, filtros activos removibles y la barra fija «Filtrar / Ordenar» en móvil. De B rescatamos la numeración de categorías y, más adelante, una posible sección oscura para amplificadores o campañas.

B es la que más impacta en una reunión, pero exige recortar cada foto, cansa en listados largos y depende de una tipografía condensada muy específica. C es la más segura pero se ve como «una tienda online más».

## 7. Estrategia de imágenes

1. **Hoy (demo):** dibujos lineales SVG propios, uno por tipo de instrumento, marcados «Imagen temporal». No son stock genérico, no dependen de URLs externas y en la dirección Taller funcionan como recurso gráfico (planos de luthier).
2. **Ideal (después de la reunión):** sesión de fotos en el local con su propio stock: fondo de papel color Ivory, luz continua, 3 tomas por producto (frente, dorso o detalle, ángulo). Es contenido propio del cliente y la mejor prueba de autenticidad.
3. **Alternativa:** material de prensa o del portal de distribuidores de cada marca, si el local es distribuidor autorizado y el uso está permitido. Se confirma marca por marca.
4. **Nunca:** hotlinking, imágenes de otras tiendas o logos de marca sin autorización.

Optimización: originales de 2400 px en `public/images/products/{slug}/{n}.jpg`, servidos con `next/image` (AVIF/WebP automáticos, `sizes` por layout, `placeholder="blur"`). Proporciones fijas (4:5 producto, 3:2 ambiente) para evitar saltos de layout. El manifiesto `src/data/mock/assets.ts` (y su espejo `docs/assets/manifest.md`) lista por producto: archivo, estado (`temporal` / `propio` / `autorizado`), fuente, licencia y qué foto falta.

## 8. Roadmap de los RFC restantes

| RFC | Alcance | Entregable verificable |
|---|---|---|
| **002 · Storefront** | Scaffold (Next 16, TS 5.9 strict, Tailwind v4 con tokens de Taller, pnpm), dominio, mocks, repositorios, layout, portada, catálogo, categorías, búsqueda, filtros y orden por URL, ficha con galería, `/local`. | Navegación completa en móvil y escritorio; `pnpm build` y `tsc` sin errores; Playwright: navegar, filtrar y buscar. |
| **003 · Commerce** | Carrito Zustand persistido, drawer, `/carrito`, checkout simulado en 3 pasos, confirmación con pedido demo. | Playwright: agregar, cambiar cantidades, recargar y conservar, completar checkout. |
| **004 · Admin** | Shell del admin, dashboard con KPIs demo, tabla de productos, alta/edición simulada, stock con historial, pedidos con cambio de estado, vista previa de importación CSV, «Restablecer demo». | Playwright: editar un producto y verlo reflejado en la tienda; ajustar stock y ver el estado en la ficha. |
| **005 · Polish y deploy** | Revisión de accesibilidad (teclado, foco, contraste), metadata y OG, estados vacíos y de error, performance de imágenes, deploy en Vercel, guion de la presentación. | URL de Vercel; Lighthouse ≥ 90 en performance y accesibilidad en móvil; recorrido de demo de 5 minutos. |

Orden de prioridad si el tiempo se acorta: 002 y 003 completos, 004 con dashboard, productos y stock (pedidos e importación como pantallas de solo lectura), 005 limitado a deploy y accesibilidad básica.

## 9. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| No hay repositorio ni proyecto en Vercel | Bloquea el deploy | Crear el repo privado y vincular Vercel al empezar el RFC-002 (necesita tu OK). |
| Fotografía | Es lo que más vende y no la tenemos | Placeholders dignos hoy y manifiesto; proponer la sesión de fotos como primer trabajo pago. |
| TypeScript 7 como `latest` | Posibles incompatibilidades | Fijar `typescript@5.9.3`. |
| Precios en ARS desactualizados | Un precio absurdo resta credibilidad frente al dueño | Rótulo «Precio de demostración» y un único archivo para ajustarlos antes de la reunión. |
| Datos inventados sobre el negocio | Daña la confianza | Dirección, horarios, contacto y marcas «a confirmar»; sin testimonios ni historia. |
| Alcance del admin | Es lo que más tiempo puede consumir | Simulación sobre el mismo store, sin CRUD genérico; recortes definidos en §8. |
| Fuentes autoalojadas | `next/font/google` descarga en el build | Funciona en Vercel; si el entorno no tiene red, se incluyen los `.woff2` en el repo (licencia OFL). |
| Navegadores de Playwright | El CDN está bloqueado en este entorno | Usar el Chromium preinstalado aquí; en CI, `playwright install` funciona normalmente. |
| Uso de marcas | Logos con derechos | Usar nombres de marca como texto, sin logos. |

## 10. Cierre del RFC-001

**Resumen de cambios:** workspace local nuevo con la documentación del RFC-001 y la exploración visual autónoma.

**Archivos creados**
- `docs/rfc/RFC-001-discovery-art-direction.md`
- `docs/design/directions.html`

**Validación:** `directions.html` se abrió en Chromium headless desde `file://`: 0 errores de consola, 0 pedidos de red externos; capturas revisadas en 1440 px y 390 px. Contrastes calculados con la fórmula WCAG 2.x.

**Limitaciones conocidas:** el HTML usa fuentes del sistema como aproximación (en macOS, B se ve con Avenir Next Condensed; en otros sistemas puede verse más ancha). Las imágenes son dibujos temporales. Los precios son referencias de demostración.

**Decisiones técnicas:** TS 5.9.3 fijo; filtros en la URL; repositorios asíncronos detrás de una interfaz; admin simulado con Zustand persistido y reseteable; sin dependencias extra.

**Próximo paso recomendado:** aprobar la dirección A (o pedir ajustes), confirmar si creo un repositorio privado en GitHub para el proyecto, y arrancar el RFC-002.
