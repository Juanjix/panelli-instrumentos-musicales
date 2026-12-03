"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CircleAlert, Expand, Minus, Plus, X } from "lucide-react";
import type { ImageAsset, Product, ProductVariant } from "@/domain/types";
import { cartErrorMessage, purchasablesFor, type SkuIndex } from "@/domain/cart";
import { formatARS, totalStock } from "@/lib/format";
import { useCartStore } from "@/stores/cart-store";
import { ProductImage } from "@/components/media/product-image";
import { StockIndicator } from "@/components/ui/stock";

interface Props {
  product: Product;
  brandName: string;
  /** Draft or archived in the demo catalogue: shown, but not purchasable. */
  unavailable?: boolean;
}

type Feedback = { kind: "ok" | "error"; text: string } | null;

/** Swatch from the variant's appearance metadata, never from its images. */
function swatch(v: ProductVariant) {
  const a = v.appearance;
  if (!a) return { background: "var(--color-tile)" };
  return a.swatchAccent
    ? {
        background: `radial-gradient(circle at 50% 55%, ${a.swatchAccent} 0 40%, ${a.swatch} 100%)`,
      }
    : { background: a.swatch };
}

export function ProductExperience({ product, brandName, unavailable = false }: Props) {
  const variants = product.variants ?? [];
  const [variantId, setVariantId] = useState(variants[0]?.id);
  // Falls back to the first variant if the catalogue changed under the selection.
  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  const images = variant?.images ?? product.images;
  const stock = variant ? variant.stock : totalStock(product);
  const price = variant?.price ?? product.price;
  const sku = variant?.sku ?? product.sku;
  const index = useMemo<SkuIndex>(
    () => Object.fromEntries(purchasablesFor(product, brandName).map((i) => [i.sku, i])),
    [product, brandName],
  );
  const purchasable = Boolean(index[sku]);
  const inCart = useCartStore((s) => (s.hydrated ? (s.lines.find((l) => l.sku === sku)?.quantity ?? 0) : 0));
  const add = useCartStore((s) => s.add);
  const remaining = Math.max(stock - inCart, 0);
  const [qty, setQty] = useState(1);
  const safeQty = Math.min(Math.max(qty, 1), Math.max(remaining, 1));
  const [feedback, setFeedback] = useState<Feedback>(null);

  function addToCart() {
    const result = add(sku, safeQty, index);
    if (result.ok) {
      const label = variant ? ` (${variant.label})` : "";
      setFeedback({
        kind: "ok",
        text: `Agregaste ${safeQty} ${safeQty === 1 ? "unidad" : "unidades"} de ${product.model}${label} al carrito.`,
      });
      setQty(1);
    } else {
      setFeedback({ kind: "error", text: cartErrorMessage(result.error) });
    }
  }

  return (
    <div className="grid gap-y-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-8">
      {/* Title block: first on mobile, right column on desktop. */}
      <div className="order-1 lg:col-span-5 lg:col-start-8 lg:row-start-1">
        <p className="text-[1rem] font-medium text-muted">{brandName}</p>
        <h1 className="mt-1 font-display text-h1 font-bold">{product.model}</h1>
        <p className="mt-2 text-[0.8125rem] text-muted tabular">SKU {sku}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ink pt-5">
          <p
            className="font-display text-[2rem] leading-none font-bold tracking-[-0.025em] tabular"
            aria-label={`Precio ${formatARS(price)}`}
            data-testid="product-price"
          >
            {formatARS(price)}
          </p>
          <StockIndicator stock={stock} className="text-[0.9375rem]" />
        </div>
        <p className="mt-2 text-[0.8125rem] text-muted">Precio y stock de demostración.</p>
      </div>

      <div className="order-2 lg:col-span-7 lg:row-span-2 lg:row-start-1">
        <Gallery key={variant?.id ?? product.id} images={images} name={product.name} />
      </div>

      <div className="order-3 lg:col-span-5 lg:col-start-8 lg:row-start-2">
        <p className="max-w-[48ch] text-[1.0625rem] leading-relaxed">{product.summary}</p>

        {variants.length > 1 && (
          <fieldset className="mt-8">
            <legend className="text-[0.9375rem] text-muted">
              {product.variantLabel ?? "Opción"}: <span className="font-semibold text-ink">{variant?.label}</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-3">
              {variants.map((v) => (
                <label key={v.id} className="group relative cursor-pointer" title={v.label}>
                  <input
                    type="radio"
                    name="variante"
                    value={v.id}
                    checked={v.id === variant?.id}
                    onChange={() => {
                      setVariantId(v.id);
                      setQty(1);
                      setFeedback(null);
                    }}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className="block size-11 rounded-full border border-ink/20 outline-offset-2 peer-checked:outline-2 peer-checked:outline-ink peer-focus-visible:outline-2 peer-focus-visible:outline-focus"
                    style={swatch(v)}
                  />
                  <span className="sr-only">
                    {v.label}
                    {v.stock <= 0 ? ", sin stock" : ""}
                  </span>
                  {v.stock <= 0 && (
                    <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
                      <span className="h-px w-[100%] rotate-[-45deg] bg-ink" />
                    </span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {unavailable ? (
          <div className="mt-8 border-t border-ink pt-5" data-testid="product-unavailable">
            <p className="font-medium">Este producto no está disponible para la venta.</p>
            <p className="mt-1 text-[0.875rem] text-muted">Fue retirado del catálogo de la demo. Mirá otras opciones en el catálogo.</p>
          </div>
        ) : stock > 0 && purchasable ? (
          <div className="mt-8">
            <div className="flex flex-wrap items-stretch gap-3">
              <div className="flex items-center rounded-full border border-ink" role="group" aria-label="Cantidad">
                <button
                  type="button"
                  onClick={() => setQty(safeQty - 1)}
                  disabled={safeQty <= 1}
                  className="grid size-12 place-items-center disabled:text-line"
                  aria-label="Restar una unidad"
                >
                  <Minus aria-hidden className="size-4" strokeWidth={1.6} />
                </button>
                <output
                  aria-live="polite"
                  aria-label="Cantidad a agregar"
                  className="w-10 text-center tabular"
                >
                  {safeQty}
                </output>
                <button
                  type="button"
                  onClick={() => setQty(safeQty + 1)}
                  disabled={safeQty >= remaining}
                  className="grid size-12 place-items-center disabled:text-line"
                  aria-label="Sumar una unidad"
                >
                  <Plus aria-hidden className="size-4" strokeWidth={1.6} />
                </button>
              </div>
              <button
                type="button"
                onClick={addToCart}
                className="min-h-12 flex-1 rounded-full bg-brand px-6 text-[1rem] font-semibold text-surface transition-colors hover:bg-brand-deep"
              >
                Agregar al carrito
              </button>
            </div>
            {inCart > 0 && (
              <p className="mt-3 text-[0.8125rem] text-muted">
                Ya tenés {inCart} {inCart === 1 ? "unidad" : "unidades"} en el carrito
                {remaining === 0 ? ": es todo el stock disponible." : "."}
              </p>
            )}
            <div aria-live="polite" role="status" className="empty:hidden">
              {feedback && (
                <p
                  className={`mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border px-3.5 py-2.5 text-[0.9375rem] ${
                    feedback.kind === "ok" ? "border-stock-ok/40 bg-surface-raised" : "border-error/40 bg-surface-raised text-error"
                  }`}
                >
                  <span className="inline-flex items-start gap-2">
                    {feedback.kind === "ok" ? (
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-stock-ok" strokeWidth={2} />
                    ) : (
                      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
                    )}
                    {feedback.text}
                  </span>
                  {feedback.kind === "ok" && (
                    <Link
                      href="/carrito"
                      className="inline-flex items-center gap-1.5 font-semibold underline decoration-red decoration-2 underline-offset-4"
                    >
                      Ver carrito
                      <ArrowRight aria-hidden className="size-3.5" strokeWidth={1.6} />
                    </Link>
                  )}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-8 border-t border-ink pt-5">
            <p className="font-medium">Sin stock por el momento.</p>
            <p className="mt-1 text-[0.875rem] text-muted">
              {variants.length > 1
                ? "Probá con otro acabado o consultá en el local."
                : "Consultá disponibilidad en el local."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Gallery({ images, name }: { images: readonly ImageAsset[]; name: string }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = images[index] ?? images[0];
  if (!current) return null;
  return (
    <div className="grid gap-3 md:grid-cols-[4.5rem_1fr] md:gap-4">
      <ul className="order-2 flex gap-2 md:order-1 md:flex-col" aria-label="Imágenes del producto">
        {images.map((img, i) => (
          <li key={img.id}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Ver imagen ${i + 1} de ${images.length}`}
              aria-current={i === index ? "true" : undefined}
              className={`block w-16 border-2 md:w-full ${i === index ? "border-ink" : "border-transparent hover:border-line"}`}
            >
              <ProductImage asset={img} sizes="72px" tag={false} decorative />
            </button>
          </li>
        ))}
      </ul>
      <div className="relative order-1 md:order-2">
        <ProductImage asset={current} sizes="(min-width: 64rem) 50vw, 100vw" priority />
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="absolute top-3 right-3 flex min-h-10 items-center gap-2 rounded-full bg-surface/90 px-3.5 text-[0.875rem] font-medium hover:bg-ink hover:text-surface"
        >
          <Expand aria-hidden className="size-4" strokeWidth={1.6} /> Ampliar
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label={`Imagen ampliada de ${name}`}
        className="m-auto h-[min(92dvh,60rem)] max-h-none w-[min(96vw,48rem)] max-w-none bg-surface p-0"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-2">
            <p className="text-[0.875rem] text-muted tabular">
              {index + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="-mr-2 grid size-11 place-items-center"
              aria-label="Cerrar imagen ampliada"
            >
              <X aria-hidden className="size-5" strokeWidth={1.6} />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <div className="mx-auto h-full max-w-full" style={{ aspectRatio: "4 / 5" }}>
              <ProductImage asset={current} sizes="96vw" className="!aspect-auto h-full" />
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
