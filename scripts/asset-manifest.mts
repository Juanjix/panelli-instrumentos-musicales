/**
 * Generates docs/assets/manifest.md from the product data.
 * Run: node scripts/asset-manifest.mts
 */
import { writeFileSync } from "node:fs";
import type { Product } from "../src/domain/types.ts";
import { products as data } from "../src/data/mock/products.ts";

const products: readonly Product[] = data;

const rows: string[] = [];
for (const p of products) {
  const sets = p.variants?.length
    ? p.variants.map((v) => ({ label: v.label, images: v.images }))
    : [{ label: "—", images: p.images }];
  for (const s of sets) {
    for (const img of s.images) {
      const status = img.kind === "photo" ? "foto" : "temporal";
      const source =
        img.kind === "photo" ? img.src : `Ilustración vectorial propia (código, tipo \`${img.art}\`, vista \`${img.view}\`)`;
      rows.push(
        `| ${p.sku} | ${p.name} | ${s.label} | \`${img.id}\` | ${status} | ${source} | Propia | Foto de producto 4:5, fondo #EDEAE1, ≥ 2400 px de alto |`,
      );
    }
  }
}

const md = `# Manifiesto de assets

Generado con \`node scripts/asset-manifest.mts\`. No editar a mano.

## Estado

- Todas las imágenes de producto son **ilustraciones temporales** dibujadas en código. Son propias, no reproducen fotos de los fabricantes y están rotuladas «Ilustración temporal» en la interfaz.
- No hay fotografía de producto ni imagen de campaña todavía: los bancos de imágenes (Wikimedia Commons, Unsplash) no son accesibles desde el entorno de desarrollo, y no usamos imágenes de fabricantes sin autorización.
- Tipografías: Newsreader e IBM Plex (SIL Open Font License 1.1), autoalojadas en \`src/fonts\`.

## Cómo reemplazar una imagen

1. Guardar el archivo en \`public/images/products/<slug>/<n>.jpg\` (proporción 4:5, fondo parejo #EDEAE1, sin sombras).
2. En \`src/data/mock/products.ts\`, cambiar el asset por \`{ kind: "photo", id, src, width, height, alt }\`.
3. Registrar fuente y licencia en esta tabla (propia del local, autorizada por la marca o con licencia que permita uso comercial).

\`next/image\` genera AVIF/WebP y tamaños responsivos; el marco 4:5 fijo evita saltos de layout.

## Pendiente prioritario

| Uso | Descripción | Origen sugerido |
|---|---|---|
| Hero de portada | Foto editorial horizontal del local o de un instrumento en contexto | Sesión de fotos en el local |
| Campañas «Tu primera guitarra» y «Para tocar en vivo» | Fotos de ambiente 4:5 o 3:2 | Sesión en el local / músicos locales con permiso |
| Productos | 3 tomas por producto: frente, detalle, clavijero o panel | Stock propio del local o material autorizado por cada marca |

## Imágenes por producto

| SKU | Producto | Variante | Asset | Estado | Fuente | Derechos | Reemplazo requerido |
|---|---|---|---|---|---|---|---|
${rows.join("\n")}
`;
writeFileSync(new URL("../docs/assets/manifest.md", import.meta.url), md);
console.log(`manifest: ${rows.length} assets`);
