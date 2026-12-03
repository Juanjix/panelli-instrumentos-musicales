/**
 * Generates docs/assets/manifest.md from the product data.
 * Run: node scripts/asset-manifest.mts
 */
import { writeFileSync } from "node:fs";
import type { Product } from "../src/domain/types.ts";
import { products as data } from "../src/data/mock/products.ts";
import { rejectedPhotos, storePhotos, type StorePhoto } from "../src/data/store-photos.ts";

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
        `| ${p.sku} | ${p.name} | ${s.label} | \`${img.id}\` | ${status} | ${source} | Propia | Foto de producto 4:5, fondo #E6DFC5, ≥ 2400 px de alto |`,
      );
    }
  }
}

const usage: Record<string, string> = {
  salon: "Hero de portada; página /local (Fig. 04)",
  strat: "Campaña «Para tocar en vivo» (portada)",
  semisolida: "Página /local (Fig. 03)",
  coleccion: "Página /local (Fig. 02)",
  fachada: "Bloque «El local» (portada); página /local (Fig. 01)",
};
const photoRows = Object.entries(storePhotos as Record<string, StorePhoto>).map(
  ([key, ph]) =>
    `| \`${ph.id}\` | \`public${ph.src}\` | ${ph.width}×${ph.height} | ${usage[key] ?? "—"} | ${ph.original} |`,
);
const rejectedRows = rejectedPhotos.map((r) => `| ${r.original} | ${r.reason} |`);

const md = `# Manifiesto de assets

Generado con \`node scripts/asset-manifest.mts\`. No editar a mano.

## Estado

- **Fotos del local (RFC-005.1):** cinco fotos reales del comercio, tomadas de su Instagram y entregadas por el cliente para esta demo el 2026-12-03. Se usan en superficies editoriales y del local (hero, una campaña, bloque «El local» y página /local). Solo se recortaron y se reexportaron sin metadatos; nunca se ampliaron.
- Resolución baja (385–685 px de ancho, recompresión de WhatsApp): los diseños las muestran como láminas enmarcadas cerca de su tamaño nativo. Para producción conviene pedir los originales.
- Todas las imágenes de producto siguen siendo **ilustraciones temporales** dibujadas en código, rotuladas «Ilustración temporal». Ninguna foto entregada es una toma de producto, ni permite confirmar el modelo exacto de un SKU del catálogo.
- No usamos imágenes de fabricantes ni de bancos de imágenes sin autorización.
- Tipografías (RFC-006.2): Inter Display y Hanken Grotesk (SIL Open Font License 1.1), autoalojadas en \`src/fonts\`.
- Identidad (RFC-006.2): el logo provisorio del comercio y las versiones tratadas de las fotos del local viven solo en \`public/_review/\` (ignorado por Git y por Vercel) hasta que el comercio apruebe su uso público. Sin esa carpeta, la tienda usa el logotipo tipográfico alternativo y las fotos originales de esta tabla.

## Cómo reemplazar una imagen

1. Guardar el archivo en \`public/images/products/<slug>/<n>.jpg\` (proporción 4:5, fondo parejo #E6DFC5, sin sombras).
2. En \`src/data/mock/products.ts\`, cambiar el asset por \`{ kind: "photo", id, src, width, height, alt }\`.
3. Registrar fuente y licencia en esta tabla (propia del local, autorizada por la marca o con licencia que permita uso comercial).

\`next/image\` genera AVIF/WebP y tamaños responsivos; el marco 4:5 fijo evita saltos de layout.

## Pendiente prioritario

| Uso | Descripción | Origen sugerido |
|---|---|---|
| Originales de las fotos del local | Los mismos archivos de Instagram en resolución completa (≥ 1600 px) | Cuenta del local |
| Campaña «Tu primera guitarra» | Foto de ambiente 4:5 o 3:2 con guitarras de inicio (clásica, acústica) | Sesión en el local |
| Productos | 3 tomas por producto: frente, detalle, clavijero o panel | Stock propio del local o material autorizado por cada marca |

## Fotos del local

| Asset | Archivo | Tamaño | Uso | Original y tratamiento |
|---|---|---|---|---|
${photoRows.join("\n")}

Fuente y derechos: Instagram del local, entregadas por el cliente como material aprobado para esta demo.

### Fotos entregadas y descartadas

| Original | Motivo |
|---|---|
${rejectedRows.join("\n")}

## Imágenes por producto

| SKU | Producto | Variante | Asset | Estado | Fuente | Derechos | Reemplazo requerido |
|---|---|---|---|---|---|---|---|
${rows.join("\n")}
`;
writeFileSync(new URL("../docs/assets/manifest.md", import.meta.url), md);
console.log(`manifest: ${rows.length} assets`);
