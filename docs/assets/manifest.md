# Manifiesto de assets

Generado con `node scripts/asset-manifest.mts`. No editar a mano.

## Estado

- **Fotos del local (RFC-005.1):** cinco fotos reales del comercio, tomadas de su Instagram y entregadas por el cliente para esta demo el 2026-12-03. Se usan en superficies editoriales y del local (hero, una campaña, bloque «El local» y página /local). Solo se recortaron y se reexportaron sin metadatos; nunca se ampliaron.
- Resolución baja (385–685 px de ancho, recompresión de WhatsApp): los diseños las muestran como láminas enmarcadas cerca de su tamaño nativo. Para producción conviene pedir los originales.
- Todas las imágenes de producto siguen siendo **ilustraciones temporales** dibujadas en código, rotuladas «Ilustración temporal». Ninguna foto entregada es una toma de producto, ni permite confirmar el modelo exacto de un SKU del catálogo.
- No usamos imágenes de fabricantes ni de bancos de imágenes sin autorización.
- Tipografías (RFC-006.2): Inter Display y Hanken Grotesk (SIL Open Font License 1.1), autoalojadas en `src/fonts`.
- Identidad (RFC-006.2): el logo provisorio del comercio y las versiones tratadas de las fotos del local viven solo en `public/_review/` (ignorado por Git y por Vercel) hasta que el comercio apruebe su uso público. Sin esa carpeta, la tienda usa el logotipo tipográfico alternativo y las fotos originales de esta tabla.

## Cómo reemplazar una imagen

1. Guardar el archivo en `public/images/products/<slug>/<n>.jpg` (proporción 4:5, fondo parejo #E6DFC5, sin sombras).
2. En `src/data/mock/products.ts`, cambiar el asset por `{ kind: "photo", id, src, width, height, alt }`.
3. Registrar fuente y licencia en esta tabla (propia del local, autorizada por la marca o con licencia que permita uso comercial).

`next/image` genera AVIF/WebP y tamaños responsivos; el marco 4:5 fijo evita saltos de layout.

## Pendiente prioritario

| Uso | Descripción | Origen sugerido |
|---|---|---|
| Originales de las fotos del local | Los mismos archivos de Instagram en resolución completa (≥ 1600 px) | Cuenta del local |
| Campaña «Tu primera guitarra» | Foto de ambiente 4:5 o 3:2 con guitarras de inicio (clásica, acústica) | Sesión en el local |
| Productos | 3 tomas por producto: frente, detalle, clavijero o panel | Stock propio del local o material autorizado por cada marca |

## Fotos del local

| Asset | Archivo | Tamaño | Uso | Original y tratamiento |
|---|---|---|---|---|
| `local-salon` | `public/images/local/salon.jpg` | 685×617 | Hero de portada; página /local (Fig. 04) | WhatsApp Image 2026-12-03 at 12.27.51 PM.jpeg (recorte superior para quitar un rótulo «Me gusta») |
| `local-strat` | `public/images/local/strat.jpg` | 552×615 | Campaña «Para tocar en vivo» (portada) | WhatsApp Image 2026-12-03 at 12.24.21 PM.jpeg |
| `local-semisolida` | `public/images/local/semisolida.jpg` | 558×668 | Página /local (Fig. 03) | WhatsApp Image 2026-12-03 at 12.24.00 PM.jpeg (recorte de 6 px de borde blanco) |
| `local-coleccion` | `public/images/local/coleccion.jpg` | 514×638 | Página /local (Fig. 02) | WhatsApp Image 2026-12-03 at 12.27.05 PM.jpeg |
| `local-fachada` | `public/images/local/fachada.jpg` | 385×330 | Bloque «El local» (portada); página /local (Fig. 01) | WhatsApp Image 2026-12-03 at 12.26.38 PM.jpeg (recorte al cartel, sin los comercios vecinos) |

Fuente y derechos: Instagram del local, entregadas por el cliente como material aprobado para esta demo.

### Fotos entregadas y descartadas

| Original | Motivo |
|---|---|
| WhatsApp Image 2026-12-03 at 12.27.30 PM.jpeg | Retrato de tres personas identificables. No hay constancia de quiénes son ni de su consentimiento para usar su imagen en un sitio comercial. |

## Imágenes por producto

| SKU | Producto | Variante | Asset | Estado | Fuente | Derechos | Reemplazo requerido |
|---|---|---|---|---|---|---|---|
| PNL-0001 | Fender Player II Stratocaster | 3-Color Sunburst | `pnl-0001-v1-full` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | 3-Color Sunburst | `pnl-0001-v1-detail` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | 3-Color Sunburst | `pnl-0001-v1-head` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | Polar White | `pnl-0001-v2-full` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | Polar White | `pnl-0001-v2-detail` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | Polar White | `pnl-0001-v2-head` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | Black | `pnl-0001-v3-full` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | Black | `pnl-0001-v3-detail` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0001 | Fender Player II Stratocaster | Black | `pnl-0001-v3-head` | temporal | Ilustración vectorial propia (código, tipo `offset`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0002 | Gibson Les Paul Standard '50s | Heritage Cherry Sunburst | `pnl-0002-v1-full` | temporal | Ilustración vectorial propia (código, tipo `singlecut`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0002 | Gibson Les Paul Standard '50s | Heritage Cherry Sunburst | `pnl-0002-v1-detail` | temporal | Ilustración vectorial propia (código, tipo `singlecut`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0002 | Gibson Les Paul Standard '50s | Heritage Cherry Sunburst | `pnl-0002-v1-head` | temporal | Ilustración vectorial propia (código, tipo `singlecut`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0002 | Gibson Les Paul Standard '50s | Tobacco Burst | `pnl-0002-v2-full` | temporal | Ilustración vectorial propia (código, tipo `singlecut`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0002 | Gibson Les Paul Standard '50s | Tobacco Burst | `pnl-0002-v2-detail` | temporal | Ilustración vectorial propia (código, tipo `singlecut`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0002 | Gibson Les Paul Standard '50s | Tobacco Burst | `pnl-0002-v2-head` | temporal | Ilustración vectorial propia (código, tipo `singlecut`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0003 | Squier Classic Vibe '50s Telecaster | — | `pnl-0003-full` | temporal | Ilustración vectorial propia (código, tipo `tele`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0003 | Squier Classic Vibe '50s Telecaster | — | `pnl-0003-detail` | temporal | Ilustración vectorial propia (código, tipo `tele`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0003 | Squier Classic Vibe '50s Telecaster | — | `pnl-0003-head` | temporal | Ilustración vectorial propia (código, tipo `tele`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0004 | Epiphone SG Standard | — | `pnl-0004-full` | temporal | Ilustración vectorial propia (código, tipo `doublecut`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0004 | Epiphone SG Standard | — | `pnl-0004-detail` | temporal | Ilustración vectorial propia (código, tipo `doublecut`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0004 | Epiphone SG Standard | — | `pnl-0004-head` | temporal | Ilustración vectorial propia (código, tipo `doublecut`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0005 | Yamaha FG800 | — | `pnl-0005-full` | temporal | Ilustración vectorial propia (código, tipo `dreadnought`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0005 | Yamaha FG800 | — | `pnl-0005-detail` | temporal | Ilustración vectorial propia (código, tipo `dreadnought`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0005 | Yamaha FG800 | — | `pnl-0005-head` | temporal | Ilustración vectorial propia (código, tipo `dreadnought`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0006 | Yamaha C40 | — | `pnl-0006-full` | temporal | Ilustración vectorial propia (código, tipo `classical`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0006 | Yamaha C40 | — | `pnl-0006-detail` | temporal | Ilustración vectorial propia (código, tipo `classical`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0006 | Yamaha C40 | — | `pnl-0006-head` | temporal | Ilustración vectorial propia (código, tipo `classical`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0007 | Gibson J-45 Standard | — | `pnl-0007-full` | temporal | Ilustración vectorial propia (código, tipo `roundshoulder`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0007 | Gibson J-45 Standard | — | `pnl-0007-detail` | temporal | Ilustración vectorial propia (código, tipo `roundshoulder`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0007 | Gibson J-45 Standard | — | `pnl-0007-head` | temporal | Ilustración vectorial propia (código, tipo `roundshoulder`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0008 | Fender Player II Precision Bass | — | `pnl-0008-full` | temporal | Ilustración vectorial propia (código, tipo `bass-p`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0008 | Fender Player II Precision Bass | — | `pnl-0008-detail` | temporal | Ilustración vectorial propia (código, tipo `bass-p`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0008 | Fender Player II Precision Bass | — | `pnl-0008-head` | temporal | Ilustración vectorial propia (código, tipo `bass-p`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0009 | Squier Classic Vibe '60s Jazz Bass | — | `pnl-0009-full` | temporal | Ilustración vectorial propia (código, tipo `bass-j`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0009 | Squier Classic Vibe '60s Jazz Bass | — | `pnl-0009-detail` | temporal | Ilustración vectorial propia (código, tipo `bass-j`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0009 | Squier Classic Vibe '60s Jazz Bass | — | `pnl-0009-head` | temporal | Ilustración vectorial propia (código, tipo `bass-j`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0010 | Ibanez SR300E | — | `pnl-0010-full` | temporal | Ilustración vectorial propia (código, tipo `bass-sr`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0010 | Ibanez SR300E | — | `pnl-0010-detail` | temporal | Ilustración vectorial propia (código, tipo `bass-sr`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0010 | Ibanez SR300E | — | `pnl-0010-head` | temporal | Ilustración vectorial propia (código, tipo `bass-sr`, vista `head`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0011 | Fender Blues Junior IV | — | `pnl-0011-full` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0011 | Fender Blues Junior IV | — | `pnl-0011-detail` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0012 | Marshall DSL20CR | — | `pnl-0012-full` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0012 | Marshall DSL20CR | — | `pnl-0012-detail` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0013 | Vox AC15C1 | — | `pnl-0013-full` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0013 | Vox AC15C1 | — | `pnl-0013-detail` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0014 | Fender Rumble 40 | — | `pnl-0014-full` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0014 | Fender Rumble 40 | — | `pnl-0014-detail` | temporal | Ilustración vectorial propia (código, tipo `amp`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0015 | Boss DS-1 Distortion | — | `pnl-0015-full` | temporal | Ilustración vectorial propia (código, tipo `pedal`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0015 | Boss DS-1 Distortion | — | `pnl-0015-detail` | temporal | Ilustración vectorial propia (código, tipo `pedal`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0016 | Ibanez TS9 Tube Screamer | — | `pnl-0016-full` | temporal | Ilustración vectorial propia (código, tipo `pedal`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0016 | Ibanez TS9 Tube Screamer | — | `pnl-0016-detail` | temporal | Ilustración vectorial propia (código, tipo `pedal`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0017 | Boss DD-8 Digital Delay | — | `pnl-0017-full` | temporal | Ilustración vectorial propia (código, tipo `pedal`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0017 | Boss DD-8 Digital Delay | — | `pnl-0017-detail` | temporal | Ilustración vectorial propia (código, tipo `pedal`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0018 | Boss GT-1 | — | `pnl-0018-full` | temporal | Ilustración vectorial propia (código, tipo `multifx`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0018 | Boss GT-1 | — | `pnl-0018-detail` | temporal | Ilustración vectorial propia (código, tipo `multifx`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0019 | Zildjian A Custom Crash 18" | — | `pnl-0019-full` | temporal | Ilustración vectorial propia (código, tipo `cymbal`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0019 | Zildjian A Custom Crash 18" | — | `pnl-0019-detail` | temporal | Ilustración vectorial propia (código, tipo `cymbal`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0020 | Yamaha DTX402K | — | `pnl-0020-full` | temporal | Ilustración vectorial propia (código, tipo `edrum`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0020 | Yamaha DTX402K | — | `pnl-0020-detail` | temporal | Ilustración vectorial propia (código, tipo `edrum`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0021 | Yamaha P-145 | — | `pnl-0021-full` | temporal | Ilustración vectorial propia (código, tipo `piano`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0021 | Yamaha P-145 | — | `pnl-0021-detail` | temporal | Ilustración vectorial propia (código, tipo `piano`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0022 | Yamaha PSR-E383 | — | `pnl-0022-full` | temporal | Ilustración vectorial propia (código, tipo `keyboard`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0022 | Yamaha PSR-E383 | — | `pnl-0022-detail` | temporal | Ilustración vectorial propia (código, tipo `keyboard`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0023 | Shure SM58 | — | `pnl-0023-full` | temporal | Ilustración vectorial propia (código, tipo `mic`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0023 | Shure SM58 | — | `pnl-0023-detail` | temporal | Ilustración vectorial propia (código, tipo `mic`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0024 | Focusrite Scarlett 2i2 (4.ª generación) | — | `pnl-0024-full` | temporal | Ilustración vectorial propia (código, tipo `interface`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0024 | Focusrite Scarlett 2i2 (4.ª generación) | — | `pnl-0024-detail` | temporal | Ilustración vectorial propia (código, tipo `interface`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0025 | D'Addario EXL110 10-46 | — | `pnl-0025-full` | temporal | Ilustración vectorial propia (código, tipo `strings`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0025 | D'Addario EXL110 10-46 | — | `pnl-0025-detail` | temporal | Ilustración vectorial propia (código, tipo `strings`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0026 | Vic Firth American Classic 5A | — | `pnl-0026-full` | temporal | Ilustración vectorial propia (código, tipo `sticks`, vista `full`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
| PNL-0026 | Vic Firth American Classic 5A | — | `pnl-0026-detail` | temporal | Ilustración vectorial propia (código, tipo `sticks`, vista `detail`) | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |
