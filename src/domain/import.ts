/**
 * Spreadsheet import: canonical schema, row validation and change
 * classification. Pure: it receives an already-parsed table (CSV or XLSX)
 * and the effective catalogue, and returns a plan. Nothing is written here;
 * the caller persists `plan.changed` atomically after explicit confirmation.
 *
 * Upsert identity is the sellable SKU.
 * - Existing simple product: precio, stock, nombre, descripcion, publicado,
 *   destacado and novedad can change. marca, categoria, subcategoria and
 *   modelo identify the product: if present they must match.
 * - Existing variant SKU: only precio and stock change. Other provided
 *   columns must match the parent product.
 * - New SKU: creates a simple product; every required column is needed.
 *   New variant hierarchies are not created by import.
 */
import {
  isPrice,
  isStock,
  localProductId,
  normalizeProduct,
  placeholderImages,
  publicationOf,
  skusOf,
  uniqueSlug,
  type Taxonomy,
} from "./catalog.ts";
import type { CategorySlug, Product, Publication } from "./types.ts";

export const IMPORT_LIMITS = { maxBytes: 5 * 1024 * 1024, maxRows: 5000 } as const;

export const IMPORT_COLUMNS = [
  { key: "sku", label: "sku", required: "siempre", help: "SKU vendible. Identifica la fila (alta o actualización)." },
  { key: "nombre", label: "nombre", required: "alta", help: "Nombre completo como se muestra en la tienda." },
  { key: "marca", label: "marca", required: "alta", help: "Marca existente (nombre o identificador)." },
  { key: "categoria", label: "categoria", required: "alta", help: "Categoría existente (nombre o identificador)." },
  { key: "subcategoria", label: "subcategoria", required: "alta", help: "Subcategoría de esa categoría." },
  { key: "modelo", label: "modelo", required: "alta", help: "Modelo del producto." },
  { key: "precio", label: "precio", required: "alta", help: "Pesos enteros, solo dígitos (p. ej. 185000)." },
  { key: "stock", label: "stock", required: "alta", help: "Unidades disponibles, entero 0 o más." },
  { key: "descripcion", label: "descripcion", required: "no", help: "Descripción breve." },
  { key: "publicado", label: "publicado", required: "no", help: "si / no. Vacío: sí en altas, sin cambios en actualizaciones." },
  { key: "destacado", label: "destacado", required: "no", help: "si / no. Muestra el producto en «Instrumentos destacados»." },
  { key: "novedad", label: "novedad", required: "no", help: "si / no. Muestra el producto en «Recién llegados»." },
] as const;

export type ColumnKey = (typeof IMPORT_COLUMNS)[number]["key"];
export type Cell = string | number | boolean | Date | null | undefined;

const ALIASES: Record<string, ColumnKey> = {
  sku: "sku",
  nombre: "nombre",
  marca: "marca",
  categoria: "categoria",
  subcategoria: "subcategoria",
  modelo: "modelo",
  precio: "precio",
  stock: "stock",
  descripcion: "descripcion",
  publicado: "publicado",
  destacado: "destacado",
  novedad: "novedad",
};

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function normalizeHeader(h: Cell): ColumnKey | null {
  if (typeof h !== "string") return null;
  return ALIASES[fold(h).replace(/ /g, "")] ?? null;
}

export type RowKind = "new" | "updated" | "unchanged" | "invalid";

export interface ImportRow {
  /** Row number as seen in the spreadsheet (header = 1). */
  row: number;
  sku: string;
  kind: RowKind;
  name: string;
  errors: string[];
  before?: { price: number; stock: number };
  after?: { price: number; stock: number };
  /** Field names that change (updates). */
  fields?: string[];
}

export interface ImportPlan {
  fileErrors: string[];
  rows: ImportRow[];
  summary: Record<RowKind, number> & { total: number };
  /** Products to upsert into the overlay (only valid, changed ones). */
  changed: Product[];
  /** True when there is something to apply and nothing invalid. */
  canApply: boolean;
}

const emptyPlan = (fileErrors: string[]): ImportPlan => ({
  fileErrors,
  rows: [],
  summary: { total: 0, new: 0, updated: 0, unchanged: 0, invalid: 0 },
  changed: [],
  canApply: false,
});

/** Cell -> trimmed text. Numbers keep their exact digits; dates are not accepted as text. */
function text(c: Cell): string | { error: string } {
  if (c === null || c === undefined) return "";
  if (typeof c === "string") return c.trim();
  if (typeof c === "number") return Number.isFinite(c) ? String(c) : { error: "valor numérico inválido" };
  if (typeof c === "boolean") return c ? "si" : "no";
  return { error: "una fecha no es un valor válido" };
}

/** Whole, non-negative amounts written with digits only. Anything else is ambiguous. */
function parseWhole(s: string): number | null {
  if (!/^\d{1,15}$/.test(s)) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : null;
}

function parseBool(s: string): boolean | null | undefined {
  if (s === "") return undefined;
  const f = fold(s);
  if (["si", "s", "true", "verdadero", "1", "x"].includes(f)) return true;
  if (["no", "n", "false", "falso", "0"].includes(f)) return false;
  return null;
}

const SKU_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,39}$/;

/**
 * Validates and classifies every row against the effective catalogue.
 * Never mutates its inputs.
 */
export function analyzeImport(
  table: readonly (readonly Cell[])[],
  effective: readonly Product[],
  taxonomy: Taxonomy,
  today: string,
): ImportPlan {
  // Header: first row with any content.
  const headerIndex = table.findIndex((r) => r.some((c) => text(c) !== ""));
  if (headerIndex < 0) return emptyPlan(["El archivo está vacío."]);
  const header = table[headerIndex]!;
  const columns = new Map<ColumnKey, number>();
  const unknown: string[] = [];
  const fileErrors: string[] = [];
  header.forEach((h, i) => {
    const key = normalizeHeader(h);
    const raw = typeof h === "string" ? h.trim() : "";
    if (!key) {
      if (raw) unknown.push(raw);
      return;
    }
    if (columns.has(key)) fileErrors.push(`La columna «${key}» aparece más de una vez.`);
    columns.set(key, i);
  });
  if (!columns.has("sku")) fileErrors.push("Falta la columna obligatoria «sku». Usá la plantilla de importación.");
  if (columns.size < 2) fileErrors.push("El archivo necesita al menos otra columna además de «sku».");
  if (unknown.length) fileErrors.push(`Columnas no reconocidas: ${unknown.map((u) => `«${u}»`).join(", ")}.`);
  if (fileErrors.length) return emptyPlan(fileErrors);

  const dataRows = table
    .slice(headerIndex + 1)
    .map((cells, i) => ({ cells, row: headerIndex + i + 2 }))
    .filter(({ cells }) => cells.some((c) => text(c) !== ""));
  if (dataRows.length === 0) return emptyPlan(["El archivo no tiene filas de datos."]);
  if (dataRows.length > IMPORT_LIMITS.maxRows) {
    return emptyPlan([`El archivo tiene ${dataRows.length} filas; el máximo es ${IMPORT_LIMITS.maxRows}.`]);
  }

  // Lookups over the effective catalogue.
  const bySku = new Map<string, { product: Product; variant: number | null }>();
  const parentSkus = new Set<string>();
  for (const p of effective) {
    if (p.variants?.length) {
      parentSkus.add(p.sku.toUpperCase());
      p.variants.forEach((v, i) => bySku.set(v.sku.toUpperCase(), { product: p, variant: i }));
    } else bySku.set(p.sku.toUpperCase(), { product: p, variant: null });
  }
  const takenIds = new Set(effective.map((p) => p.id));
  const takenSlugs = new Set(effective.map((p) => p.slug));
  const findBrand = (s: string) => taxonomy.brands.find((b) => b.slug === s || fold(b.name) === fold(s));
  const findCategory = (s: string) =>
    taxonomy.categories.find((c) => c.slug === s || fold(c.name) === fold(s) || fold(c.shortName) === fold(s));

  // Duplicate SKUs inside the file invalidate every occurrence.
  const occurrences = new Map<string, number[]>();
  for (const { cells, row } of dataRows) {
    const t = text(cells[columns.get("sku")!]);
    if (typeof t === "string" && t) occurrences.set(t.toUpperCase(), [...(occurrences.get(t.toUpperCase()) ?? []), row]);
  }

  const working = new Map<string, Product>(); // productId -> working copy (updates)
  const created: Product[] = [];
  const rows: ImportRow[] = [];

  for (const { cells, row } of dataRows) {
    const errors: string[] = [];
    const get = (k: ColumnKey): string => {
      const i = columns.get(k);
      if (i === undefined) return "";
      const t = text(cells[i]);
      if (typeof t !== "string") {
        errors.push(`«${k}»: ${t.error}.`);
        return "";
      }
      return t;
    };
    const sku = get("sku");
    const v = {
      nombre: get("nombre"),
      marca: get("marca"),
      categoria: get("categoria"),
      subcategoria: get("subcategoria"),
      modelo: get("modelo"),
      precio: get("precio"),
      stock: get("stock"),
      descripcion: get("descripcion"),
      publicado: get("publicado"),
      destacado: get("destacado"),
      novedad: get("novedad"),
    };

    const price = v.precio === "" ? undefined : parseWhole(v.precio);
    const stock = v.stock === "" ? undefined : parseWhole(v.stock);
    if (price === null || (price !== undefined && !isPrice(price)))
      errors.push(`Precio inválido «${v.precio}»: usá pesos enteros, solo dígitos y mayor a cero (sin puntos, comas ni $).`);
    if (stock === null || (stock !== undefined && !isStock(stock)))
      errors.push(`Stock inválido «${v.stock}»: usá un número entero, cero o más.`);
    const flags = {
      publicado: parseBool(v.publicado),
      destacado: parseBool(v.destacado),
      novedad: parseBool(v.novedad),
    };
    for (const [k, val] of Object.entries(flags)) if (val === null) errors.push(`«${k}» tiene que ser «si» o «no».`);

    if (!sku) errors.push("Falta el SKU.");
    else if (!SKU_RE.test(sku)) errors.push(`SKU inválido «${sku}»: letras, números, punto, guion o guion bajo (2 a 40).`);
    const dups = sku ? (occurrences.get(sku.toUpperCase()) ?? []) : [];
    if (dups.length > 1) errors.push(`SKU repetido en las filas ${dups.join(", ")}.`);
    if (sku && parentSkus.has(sku.toUpperCase()))
      errors.push("Ese SKU corresponde a un producto con variantes: usá el SKU de cada variante.");

    const hit = sku ? bySku.get(sku.toUpperCase()) : undefined;
    const base: ImportRow = { row, sku, kind: "invalid", name: v.nombre || v.modelo, errors };

    if (hit) {
      const current = working.get(hit.product.id) ?? hit.product;
      base.name = current.name;
      // Identity checks.
      const brand = v.marca ? findBrand(v.marca) : undefined;
      if (v.marca && brand?.slug !== current.brandSlug) errors.push("No se puede cambiar la marca de un SKU existente.");
      const cat = v.categoria ? findCategory(v.categoria) : undefined;
      if (v.categoria && cat?.slug !== current.category) errors.push("No se puede cambiar la categoría de un SKU existente.");
      if (v.subcategoria) {
        const c = taxonomy.categories.find((x) => x.slug === current.category);
        const sub = c?.subcategories.find((s) => s.slug === v.subcategoria || fold(s.name) === fold(v.subcategoria));
        if (sub?.slug !== current.subcategory) errors.push("No se puede cambiar la subcategoría de un SKU existente.");
      }
      if (v.modelo && fold(v.modelo) !== fold(current.model)) errors.push("No se puede cambiar el modelo de un SKU existente.");

      if (hit.variant !== null) {
        const variant = current.variants![hit.variant]!;
        base.name = `${current.name} · ${variant.label}`;
        if (v.nombre && fold(v.nombre) !== fold(current.name)) errors.push("En variantes solo se actualizan precio y stock.");
        if (v.descripcion && v.descripcion !== current.summary) errors.push("En variantes solo se actualizan precio y stock.");
        for (const k of ["publicado", "destacado", "novedad"] as const) {
          const want = flags[k];
          const has = k === "publicado" ? publicationOf(current) === "published" : k === "destacado" ? current.featured : current.newArrival;
          if (want !== undefined && want !== null && want !== has) {
            errors.push("En variantes solo se actualizan precio y stock.");
            break;
          }
        }
        base.before = { price: variant.price, stock: variant.stock };
        if (errors.length) {
          rows.push(base);
          continue;
        }
        const next = { price: price ?? variant.price, stock: stock ?? variant.stock };
        base.after = next;
        const fields = [next.price !== variant.price && "precio", next.stock !== variant.stock && "stock"].filter(Boolean) as string[];
        if (fields.length) {
          const variants = current.variants!.map((x, i) => (i === hit.variant ? { ...x, ...next } : x));
          working.set(current.id, normalizeProduct({ ...current, variants }));
        }
        rows.push({ ...base, kind: fields.length ? "updated" : "unchanged", fields });
        continue;
      }

      base.before = { price: current.price, stock: current.stock };
      if (errors.length) {
        rows.push(base);
        continue;
      }
      const publication: Publication | undefined =
        flags.publicado === undefined || flags.publicado === null
          ? undefined
          : flags.publicado
            ? "published"
            : publicationOf(current) === "archived"
              ? "archived"
              : "draft";
      const next: Product = {
        ...current,
        price: price ?? current.price,
        stock: stock ?? current.stock,
        name: v.nombre || current.name,
        summary: v.descripcion || current.summary,
        featured: flags.destacado ?? current.featured,
        newArrival: flags.novedad ?? current.newArrival,
        publication: publication ?? current.publication,
      };
      const fields = [
        next.price !== current.price && "precio",
        next.stock !== current.stock && "stock",
        next.name !== current.name && "nombre",
        next.summary !== current.summary && "descripcion",
        next.featured !== current.featured && "destacado",
        next.newArrival !== current.newArrival && "novedad",
        publicationOf(next) !== publicationOf(current) && "publicado",
      ].filter(Boolean) as string[];
      base.after = { price: next.price, stock: next.stock };
      if (fields.length) working.set(current.id, normalizeProduct(next));
      rows.push({ ...base, kind: fields.length ? "updated" : "unchanged", fields });
      continue;
    }

    // New SKU: every required column.
    const missing = (["nombre", "marca", "categoria", "subcategoria", "modelo", "precio", "stock"] as const).filter((k) => !v[k]);
    if (missing.length) errors.push(`Para dar de alta faltan: ${missing.join(", ")}.`);
    const brand = v.marca ? findBrand(v.marca) : undefined;
    if (v.marca && !brand) errors.push(`Marca desconocida «${v.marca}». Usá una marca existente.`);
    const cat = v.categoria ? findCategory(v.categoria) : undefined;
    if (v.categoria && !cat) errors.push(`Categoría desconocida «${v.categoria}».`);
    const sub = cat && v.subcategoria ? cat.subcategories.find((s) => s.slug === v.subcategoria || fold(s.name) === fold(v.subcategoria)) : undefined;
    if (cat && v.subcategoria && !sub) errors.push(`«${v.subcategoria}» no es una subcategoría de ${cat.name}.`);
    if (errors.length || !brand || !cat || !sub || price === undefined || price === null || stock === undefined || stock === null) {
      rows.push(base);
      continue;
    }
    const id = localProductId(sku, takenIds);
    takenIds.add(id);
    const slug = uniqueSlug(`${brand.name} ${v.modelo}`, takenSlugs);
    takenSlugs.add(slug);
    const product: Product = normalizeProduct({
      id,
      sku,
      slug,
      brandSlug: brand.slug,
      model: v.modelo,
      name: v.nombre,
      category: cat.slug as CategorySlug,
      subcategory: sub.slug,
      summary: v.descripcion || "Descripción a confirmar.",
      price,
      stock,
      images: placeholderImages(id, v.nombre, cat.slug as CategorySlug),
      specs: [],
      featured: flags.destacado ?? false,
      newArrival: flags.novedad ?? false,
      addedAt: today,
      publication: flags.publicado === false ? "draft" : "published",
    });
    created.push(product);
    rows.push({ ...base, kind: "new", name: product.name, after: { price, stock } });
  }

  const summary = { total: rows.length, new: 0, updated: 0, unchanged: 0, invalid: 0 };
  for (const r of rows) summary[r.kind]++;
  const changed = [...working.values(), ...created];
  return {
    fileErrors: [],
    rows,
    summary,
    changed: summary.invalid ? [] : changed,
    canApply: summary.invalid === 0 && changed.length > 0,
  };
}

/** SKUs that a plan would write, for sanity checks in tests. */
export const changedSkus = (plan: ImportPlan) => plan.changed.flatMap(skusOf);
