"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  ART_KINDS,
  DEFAULT_ART,
  NEUTRAL_PALETTE,
  isPrice,
  localProductId,
  normalizeProduct,
  publicationOf,
  slugify,
  uniqueSlug,
  upsertOverlay,
  validateProduct,
  type FieldErrors,
} from "@/domain/catalog";
import type { ArtKind, CategorySlug, ImageAsset, Product, ProductVariant, Publication } from "@/domain/types";
import { formatARS } from "@/lib/format";
import { taxonomy, useCatalogStore } from "@/stores/catalog-store";
import { ProductImage } from "@/components/media/product-image";
import { AdminTitle, BTN_PRIMARY, BTN_SECONDARY, Field, INPUT, Loading, PublicationBadge, SELECT } from "./ui";

interface VariantDraft {
  id: string;
  sku: string;
  label: string;
  price: string;
  stock: string;
  swatch: string;
  images?: readonly ImageAsset[];
}

interface Draft {
  name: string;
  model: string;
  brandSlug: string;
  category: CategorySlug | "";
  subcategory: string;
  summary: string;
  slug: string;
  sku: string;
  price: string;
  stock: string;
  featured: boolean;
  newArrival: boolean;
  publication: Publication;
  hasVariants: boolean;
  variantLabel: string;
  variants: VariantDraft[];
  art: ArtKind;
  color: string;
}

const ART_LABEL: Partial<Record<ArtKind, string>> = {
  offset: "Guitarra eléctrica (offset)",
  singlecut: "Guitarra eléctrica (single cut)",
  tele: "Guitarra eléctrica (tele)",
  doublecut: "Guitarra eléctrica (double cut)",
  dreadnought: "Guitarra acústica",
  roundshoulder: "Guitarra acústica (round shoulder)",
  classical: "Guitarra clásica",
  "bass-p": "Bajo (P)",
  "bass-j": "Bajo (J)",
  "bass-sr": "Bajo (SR)",
  amp: "Amplificador",
  pedal: "Pedal",
  multifx: "Multiefectos",
  cymbal: "Platillo",
  edrum: "Batería electrónica",
  piano: "Piano digital",
  keyboard: "Teclado",
  mic: "Micrófono",
  interface: "Interfaz de audio",
  strings: "Cuerdas",
  sticks: "Palillos",
};

/** Parses a whole-number field; anything else (decimals, separators) is NaN. */
const int = (s: string) => (/^\d{1,15}$/.test(s.trim()) ? Number(s.trim()) : Number.NaN);

function toDraft(p: Product | null): Draft {
  if (!p) {
    return {
      name: "",
      model: "",
      brandSlug: "",
      category: "",
      subcategory: "",
      summary: "",
      slug: "",
      sku: "",
      price: "",
      stock: "0",
      featured: false,
      newArrival: true,
      publication: "published",
      hasVariants: false,
      variantLabel: "Acabado",
      variants: [],
      art: "offset",
      color: NEUTRAL_PALETTE.primary,
    };
  }
  const first = p.images[0];
  return {
    name: p.name,
    model: p.model,
    brandSlug: p.brandSlug,
    category: p.category,
    subcategory: p.subcategory,
    summary: p.summary,
    slug: p.slug,
    sku: p.sku,
    price: String(p.price),
    stock: String(p.stock),
    featured: p.featured,
    newArrival: p.newArrival,
    publication: publicationOf(p),
    hasVariants: Boolean(p.variants?.length),
    variantLabel: p.variantLabel ?? "Acabado",
    variants: (p.variants ?? []).map((v) => ({
      id: v.id,
      sku: v.sku,
      label: v.label,
      price: String(v.price),
      stock: String(v.stock),
      swatch: v.appearance?.swatch ?? "#8A857A",
      images: v.images,
    })),
    art: first?.kind === "illustration" ? first.art : "offset",
    color: first?.kind === "illustration" ? first.palette.primary : NEUTRAL_PALETTE.primary,
  };
}

export function ProductEditor({ productId }: { productId?: string }) {
  const hydrated = useCatalogStore((s) => s.hydrated);
  const all = useCatalogStore((s) => s.all);
  if (!hydrated) return <Loading />;
  const existing = productId ? (all.find((p) => p.id === productId) ?? null) : null;
  if (productId && !existing) {
    return (
      <div className="py-10">
        <h1 className="font-display font-semibold text-[2rem]">No encontramos ese producto.</h1>
        <p className="mt-2 text-muted">Puede que se haya restablecido la demo en este navegador.</p>
        <Link href="/admin/productos" className="mt-6 inline-flex min-h-11 items-center underline underline-offset-4">
          Volver a productos
        </Link>
      </div>
    );
  }
  return <EditorForm key={existing?.id ?? "nuevo"} existing={existing} />;
}

function EditorForm({ existing }: { existing: Product | null }) {
  const router = useRouter();
  const saved = useSearchParams().get("guardado");
  const all = useCatalogStore((s) => s.all);
  const overlay = useCatalogStore((s) => s.overlay);
  const commit = useCatalogStore((s) => s.commit);
  const [d, setD] = useState<Draft>(() => toDraft(existing));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(saved ? "Cambios guardados. Ya se ven en la tienda de este navegador." : null);
  const busy = useRef(false);
  const isNew = !existing;
  const category = taxonomy.categories.find((c) => c.slug === d.category);
  const others = useMemo(() => all.filter((p) => p.id !== existing?.id), [all, existing]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((prev) => ({ ...prev, [k]: v }));
  const setVariant = (i: number, patch: Partial<VariantDraft>) =>
    setD((prev) => ({ ...prev, variants: prev.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));

  function build(): Product | null {
    if (!d.category) {
      setErrors({ category: "Elegí una categoría." });
      return null;
    }
    const takenIds = new Set(all.map((p) => p.id));
    const firstSku = (d.hasVariants ? d.variants[0]?.sku : d.sku)?.trim() || "producto";
    const id = existing?.id ?? localProductId(firstSku, takenIds);
    const brand = taxonomy.brands.find((b) => b.slug === d.brandSlug)?.name ?? "";
    const slug = existing
      ? existing.slug
      : d.slug.trim() || uniqueSlug(`${brand} ${d.model}`, new Set(all.map((p) => p.slug)));
    const images: readonly ImageAsset[] =
      existing && existing.images.length
        ? existing.images
        : [
            {
              kind: "illustration",
              id: `${id}-full`,
              art: d.art,
              view: "full",
              palette: { primary: d.color, trim: NEUTRAL_PALETTE.trim },
              alt: `Ilustración temporal de ${d.name.trim() || d.model.trim()}`,
            },
          ];
    const usedVariantIds = new Set<string>();
    const variants: ProductVariant[] | undefined = d.hasVariants
      ? d.variants.map((v, i) => {
          let vid = v.id || `${id}-v${i + 1}`;
          while (usedVariantIds.has(vid)) vid = `${vid}x`;
          usedVariantIds.add(vid);
          return {
            id: vid,
            sku: v.sku.trim(),
            label: v.label.trim(),
            price: int(v.price),
            stock: int(v.stock),
            images: v.images?.length ? v.images : images,
            appearance: { swatch: /^#[0-9a-fA-F]{6}$/.test(v.swatch) ? v.swatch : "#8A857A" },
          };
        })
      : undefined;
    const product: Product = {
      ...(existing ?? {}),
      id,
      sku: d.hasVariants ? (existing?.sku ?? `${firstSku}-BASE`) : d.sku.trim(),
      slug,
      brandSlug: d.brandSlug,
      model: d.model.trim(),
      name: d.name.trim(),
      category: d.category,
      subcategory: d.subcategory,
      summary: d.summary.trim(),
      price: d.hasVariants ? 1 : int(d.price),
      stock: d.hasVariants ? 0 : int(d.stock),
      images,
      specs: existing?.specs ?? [],
      variants,
      variantLabel: d.hasVariants ? d.variantLabel.trim() || "Opción" : undefined,
      featured: d.featured,
      newArrival: d.newArrival,
      addedAt: existing?.addedAt ?? new Date().toISOString().slice(0, 10),
      publication: d.publication,
    };
    return normalizeProduct(product);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setMessage(null);
    const product = build();
    if (!product) {
      busy.current = false;
      return;
    }
    const errs = validateProduct(product, others, taxonomy);
    if (d.hasVariants && d.variants.length === 0) errs.variants = "Agregá al menos una variante o desactivá las variantes.";
    if (!d.summary.trim()) errs.summary = "Escribí una descripción breve (podés poner «Descripción a confirmar»).";
    setErrors(errs);
    if (Object.keys(errs).length) {
      busy.current = false;
      setMessage("Revisá los campos marcados.");
      return;
    }
    const result = commit(upsertOverlay(overlay, [product]));
    busy.current = false;
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    if (isNew) router.replace(`/admin/productos/${product.id}?guardado=1`);
    else setMessage("Cambios guardados. Ya se ven en la tienda de este navegador.");
  }

  const err = (k: string) => errors[k];
  const inv = (k: string) => (errors[k] ? true : undefined);
  const preview: ImageAsset | undefined =
    existing?.images[0] ??
    ({
      kind: "illustration",
      id: "preview",
      art: d.art,
      view: "full",
      palette: { primary: d.color, trim: NEUTRAL_PALETTE.trim },
      alt: "Vista previa",
    } satisfies ImageAsset);

  return (
    <form onSubmit={save} noValidate>
      <AdminTitle
        title={isNew ? "Nuevo producto" : existing.name}
        description={
          isNew
            ? "Se guarda en el catálogo de la demo de este navegador. No se inventan especificaciones: la ficha muestra solo lo que cargues."
            : `SKU ${existing.variants?.length ? existing.variants.map((v) => v.sku).join(", ") : existing.sku}`
        }
        actions={
          <>
            {!isNew && publicationOf(existing) === "published" && (
              <Link href={`/productos/${existing.slug}`} className={BTN_SECONDARY}>
                Ver en tienda
              </Link>
            )}
            <button type="submit" className={BTN_PRIMARY}>
              {isNew ? "Crear producto" : "Guardar cambios"}
            </button>
          </>
        }
      />
      <div role="status" aria-live="polite" className="empty:hidden">
        {message && (
          <p className="mb-6 border-l-2 border-brand py-1 pl-3 text-[0.875rem]" data-testid="editor-message">
            {message}
          </p>
        )}
      </div>

      <div className="grid gap-10 lg:grid-cols-12 [&>*]:min-w-0">
        <div className="space-y-8 lg:col-span-8">
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display font-semibold text-[1.375rem]">Datos del producto</legend>
            <div className="sm:col-span-2">
              <Field id="f-name" label="Nombre completo" error={err("name")} hint="Como se muestra en la tienda, p. ej. «Marca Demo Pedal Overdrive».">
                <input id="f-name" className={INPUT} value={d.name} onChange={(e) => set("name", e.target.value)} aria-invalid={inv("name")} required />
              </Field>
            </div>
            <Field id="f-model" label="Modelo" error={err("model")}>
              <input id="f-model" className={INPUT} value={d.model} onChange={(e) => set("model", e.target.value)} aria-invalid={inv("model")} required />
            </Field>
            <Field id="f-brand" label="Marca" error={err("brandSlug")}>
              <select id="f-brand" className={SELECT} value={d.brandSlug} onChange={(e) => set("brandSlug", e.target.value)} aria-invalid={inv("brandSlug")}>
                <option value="">Elegí una marca</option>
                {taxonomy.brands.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="f-cat" label="Categoría" error={err("category")}>
              <select
                id="f-cat"
                className={SELECT}
                value={d.category}
                onChange={(e) => {
                  const c = e.target.value as CategorySlug | "";
                  setD((prev) => ({ ...prev, category: c, subcategory: "", art: c ? DEFAULT_ART[c] : prev.art }));
                }}
                aria-invalid={inv("category")}
              >
                <option value="">Elegí una categoría</option>
                {taxonomy.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="f-sub" label="Subcategoría" error={err("subcategory")}>
              <select id="f-sub" className={SELECT} value={d.subcategory} onChange={(e) => set("subcategory", e.target.value)} disabled={!category} aria-invalid={inv("subcategory")}>
                <option value="">{category ? "Elegí una subcategoría" : "Primero elegí la categoría"}</option>
                {category?.subcategories.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field id="f-summary" label="Descripción" error={err("summary")}>
                <textarea
                  id="f-summary"
                  rows={3}
                  className={`${INPUT} py-2`}
                  value={d.summary}
                  onChange={(e) => set("summary", e.target.value)}
                  aria-invalid={inv("summary")}
                />
              </Field>
            </div>
            {isNew && (
              <div className="sm:col-span-2">
                <Field id="f-slug" label="Identificador web (opcional)" error={err("slug")} hint="Si lo dejás vacío se arma con la marca y el modelo.">
                  <input
                    id="f-slug"
                    className={INPUT}
                    value={d.slug}
                    onChange={(e) => set("slug", slugify(e.target.value))}
                    aria-invalid={inv("slug")}
                    placeholder="marca-modelo"
                  />
                </Field>
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-3 font-display font-semibold text-[1.375rem]">Precio, stock y variantes</legend>
            <label className="mb-4 flex items-center gap-3 text-[0.9375rem]">
              <input
                type="checkbox"
                className="size-4 accent-ink"
                checked={d.hasVariants}
                onChange={(e) => {
                  const on = e.target.checked;
                  setD((prev) =>
                    on && prev.variants.length === 0
                      ? {
                          ...prev,
                          hasVariants: true,
                          variants: [{ id: "", sku: prev.sku, label: "", price: prev.price, stock: prev.stock, swatch: prev.color }],
                        }
                      : { ...prev, hasVariants: on },
                  );
                }}
              />
              Este producto tiene variantes (acabado, color, tamaño)
            </label>
            {!d.hasVariants ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="f-sku" label="SKU" error={err("sku")}>
                  <input id="f-sku" className={`${INPUT} tabular`} value={d.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} aria-invalid={inv("sku")} />
                </Field>
                <Field id="f-price" label="Precio (ARS, sin centavos)" error={err("price")} hint={isPrice(int(d.price)) ? formatARS(int(d.price)) : undefined}>
                  <input id="f-price" inputMode="numeric" className={`${INPUT} tabular`} value={d.price} onChange={(e) => set("price", e.target.value)} aria-invalid={inv("price")} />
                </Field>
                <Field id="f-stock" label="Stock" error={err("stock")}>
                  <input id="f-stock" inputMode="numeric" className={`${INPUT} tabular`} value={d.stock} onChange={(e) => set("stock", e.target.value)} aria-invalid={inv("stock")} />
                </Field>
              </div>
            ) : (
              <div>
                <div className="max-w-xs">
                  <Field id="f-vlabel" label="Nombre del selector">
                    <input id="f-vlabel" className={INPUT} value={d.variantLabel} onChange={(e) => set("variantLabel", e.target.value)} />
                  </Field>
                </div>
                {errors.variants && <p className="mt-3 text-[0.8125rem] text-error">{errors.variants}</p>}
                <ol className="mt-4 space-y-3">
                  {d.variants.map((v, i) => (
                    <li key={i} className="grid gap-3 border-t border-line pt-3 sm:grid-cols-[1.4fr_1fr_1fr_0.7fr_auto_auto] sm:items-end" data-testid="variant-row">
                      <Field id={`v-${i}-label`} label={`Variante ${i + 1}`} error={err(`variants.${i}.label`)}>
                        <input id={`v-${i}-label`} className={INPUT} value={v.label} onChange={(e) => setVariant(i, { label: e.target.value })} aria-invalid={inv(`variants.${i}.label`)} />
                      </Field>
                      <Field id={`v-${i}-sku`} label="SKU" error={err(`variants.${i}.sku`)}>
                        <input id={`v-${i}-sku`} className={`${INPUT} tabular`} value={v.sku} onChange={(e) => setVariant(i, { sku: e.target.value.toUpperCase() })} aria-invalid={inv(`variants.${i}.sku`)} />
                      </Field>
                      <Field id={`v-${i}-price`} label="Precio" error={err(`variants.${i}.price`)}>
                        <input id={`v-${i}-price`} inputMode="numeric" className={`${INPUT} tabular`} value={v.price} onChange={(e) => setVariant(i, { price: e.target.value })} aria-invalid={inv(`variants.${i}.price`)} />
                      </Field>
                      <Field id={`v-${i}-stock`} label="Stock" error={err(`variants.${i}.stock`)}>
                        <input id={`v-${i}-stock`} inputMode="numeric" className={`${INPUT} tabular`} value={v.stock} onChange={(e) => setVariant(i, { stock: e.target.value })} aria-invalid={inv(`variants.${i}.stock`)} />
                      </Field>
                      <div>
                        <label htmlFor={`v-${i}-swatch`} className="mb-1.5 block text-[0.8125rem] font-medium">
                          Muestra
                        </label>
                        <input id={`v-${i}-swatch`} type="color" value={v.swatch} onChange={(e) => setVariant(i, { swatch: e.target.value })} className="h-11 w-14 border border-ink/70 bg-surface" />
                      </div>
                      <button
                        type="button"
                        onClick={() => setD((prev) => ({ ...prev, variants: prev.variants.filter((_, j) => j !== i) }))}
                        className="inline-flex min-h-11 items-center gap-1.5 text-[0.8125rem] text-brand"
                        aria-label={`Quitar variante ${i + 1}`}
                      >
                        <Trash2 aria-hidden className="size-4" strokeWidth={1.6} />
                      </button>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  onClick={() =>
                    setD((prev) => ({
                      ...prev,
                      variants: [...prev.variants, { id: "", sku: "", label: "", price: prev.variants.at(-1)?.price ?? "", stock: "0", swatch: "#8A857A" }],
                    }))
                  }
                  className="mt-4 inline-flex min-h-11 items-center gap-2 text-[0.875rem] underline underline-offset-4"
                >
                  <Plus aria-hidden className="size-4" strokeWidth={1.6} /> Agregar variante
                </button>
                <p className="mt-3 text-[0.75rem] text-muted">
                  Con variantes, el stock del producto es la suma de sus variantes y el precio que se muestra es el menor.
                </p>
              </div>
            )}
          </fieldset>
        </div>

        <aside className="space-y-8 lg:col-span-4">
          <fieldset>
            <legend className="mb-3 font-display font-semibold text-[1.375rem]">Publicación</legend>
            <div className="space-y-2">
              {(["published", "draft", "archived"] as const).map((p) => (
                <label key={p} className="flex items-center gap-3 text-[0.9375rem]">
                  <input type="radio" name="publicacion" className="size-4 accent-ink" checked={d.publication === p} onChange={() => set("publication", p)} />
                  <PublicationBadge value={p} />
                  <span className="text-[0.8125rem] text-muted">
                    {p === "published" ? "Visible y a la venta" : p === "draft" ? "Oculto, en preparación" : "Retirado, no se vende"}
                  </span>
                </label>
              ))}
            </div>
            <div className="mt-5 space-y-2 border-t border-line pt-4">
              <label className="flex items-center gap-3 text-[0.9375rem]">
                <input type="checkbox" className="size-4 accent-ink" checked={d.featured} onChange={(e) => set("featured", e.target.checked)} />
                Destacado (sección «Instrumentos destacados»)
              </label>
              <label className="flex items-center gap-3 text-[0.9375rem]">
                <input type="checkbox" className="size-4 accent-ink" checked={d.newArrival} onChange={(e) => set("newArrival", e.target.checked)} />
                Recién llegado (sección «Recién llegados»)
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 font-display font-semibold text-[1.375rem]">Imagen</legend>
            <div className="w-56">
              <ProductImage asset={preview} sizes="224px" />
            </div>
            {isNew ? (
              <div className="mt-4 grid gap-3">
                <Field id="f-art" label="Ilustración temporal" hint="Se reemplaza por una foto autorizada más adelante.">
                  <select id="f-art" className={SELECT} value={d.art} onChange={(e) => set("art", e.target.value as ArtKind)}>
                    {ART_KINDS.map((a) => (
                      <option key={a} value={a}>
                        {ART_LABEL[a] ?? a}
                      </option>
                    ))}
                  </select>
                </Field>
                <div>
                  <label htmlFor="f-color" className="mb-1.5 block text-[0.8125rem] font-medium">
                    Color de la ilustración
                  </label>
                  <input id="f-color" type="color" value={d.color} onChange={(e) => set("color", e.target.value)} className="h-11 w-20 border border-ink/70 bg-surface" />
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[0.8125rem] text-muted">
                Se conservan las {existing.images.length} imágenes del manifiesto de assets. Cambiar imágenes queda fuera de
                esta demo.
              </p>
            )}
          </fieldset>

          {!isNew && existing.specs.length > 0 && (
            <div className="text-[0.8125rem] text-muted">
              <p className="font-medium text-ink">Características</p>
              <p className="mt-1">Se conservan las {existing.specs.length} características verificadas de la ficha. No se editan desde acá.</p>
            </div>
          )}
        </aside>
      </div>
      <div className="mt-10 flex flex-wrap gap-3 border-t border-ink pt-5">
        <button type="submit" className={BTN_PRIMARY}>
          {isNew ? "Crear producto" : "Guardar cambios"}
        </button>
        <Link href="/admin/productos" className={BTN_SECONDARY}>
          Volver a productos
        </Link>
      </div>
    </form>
  );
}

