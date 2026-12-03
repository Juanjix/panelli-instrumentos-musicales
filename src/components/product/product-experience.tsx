"use client";

import { useRef, useState } from "react";
import { Expand, Minus, Plus, X } from "lucide-react";
import type { ImageAsset, Product, ProductVariant } from "@/domain/types";
import { formatARS, totalStock } from "@/lib/format";
import { ProductImage } from "@/components/media/product-image";
import { StockIndicator } from "@/components/ui/stock";

/** Line item handed to the cart in RFC-003. */
export interface CartLineInput {
  productId: string;
  variantId?: string;
  sku: string;
  quantity: number;
}

interface Props {
  product: Product;
  brandName: string;
  /** Integration point for RFC-003. Without it, purchase is shown as not yet enabled. */
  onAddToCart?: (line: CartLineInput) => void;
}

function swatch(v: ProductVariant) {
  const img = v.images[0];
  if (img?.kind !== "illustration") return { background: "#EDEAE1" };
  const { primary, secondary } = img.palette;
  return secondary
    ? { background: `radial-gradient(circle at 50% 55%, ${secondary} 0 40%, ${primary} 100%)` }
    : { background: primary };
}

export function ProductExperience({ product, brandName, onAddToCart }: Props) {
  const variants = product.variants ?? [];
  const [variantId, setVariantId] = useState(variants[0]?.id);
  const variant = variants.find((v) => v.id === variantId);
  const images = variant?.images ?? product.images;
  const stock = variant ? variant.stock : totalStock(product);
  const price = variant?.price ?? product.price;
  const sku = variant?.sku ?? product.sku;
  const [qty, setQty] = useState(1);
  const safeQty = Math.min(Math.max(qty, 1), Math.max(stock, 1));

  return (
    <div className="grid gap-y-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-8">
      {/* Title block: first on mobile, right column on desktop. */}
      <div className="order-1 lg:col-span-5 lg:col-start-8 lg:row-start-1">
        <p className="label text-stone">{brandName}</p>
        <h1 className="mt-3 font-serif text-h1">{product.model}</h1>
        <p className="mt-3 font-mono text-[0.6875rem] text-stone">SKU {sku}</p>
        <div className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t border-ink pt-5">
          <p className="font-mono text-[1.625rem] tabular" aria-label={`Precio ${formatARS(price)}`}>
            {formatARS(price)}
          </p>
          <StockIndicator stock={stock} className="text-[0.875rem]" />
        </div>
        <p className="mt-2 text-[0.75rem] text-stone">Precio y stock de demostración.</p>
      </div>

      <div className="order-2 lg:col-span-7 lg:row-span-2 lg:row-start-1">
        <Gallery key={variant?.id ?? product.id} images={images} name={product.name} />
      </div>

      <div className="order-3 lg:col-span-5 lg:col-start-8 lg:row-start-2">
        <p className="max-w-[48ch] text-[1rem] leading-relaxed">{product.summary}</p>

        {variants.length > 1 && (
          <fieldset className="mt-8">
            <legend className="text-[0.875rem]">
              {product.variantLabel ?? "Opción"}: <span className="font-medium">{variant?.label}</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-3">
              {variants.map((v) => (
                <label key={v.id} className="group relative cursor-pointer" title={v.label}>
                  <input
                    type="radio"
                    name="variante"
                    value={v.id}
                    checked={v.id === variantId}
                    onChange={() => {
                      setVariantId(v.id);
                      setQty(1);
                    }}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className="block size-11 border border-rule outline-offset-2 peer-checked:outline-2 peer-checked:outline-ink peer-focus-visible:outline-2 peer-focus-visible:outline-copper-text"
                    style={swatch(v)}
                  />
                  <span className="sr-only">
                    {v.label}
                    {v.stock <= 0 ? ", sin stock" : ""}
                  </span>
                  {v.stock <= 0 && (
                    <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
                      <span className="h-px w-[130%] rotate-[-45deg] bg-ink" />
                    </span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {stock > 0 ? (
          <div className="mt-8 flex flex-wrap items-stretch gap-3">
            <div className="flex items-center border border-ink" role="group" aria-label="Cantidad">
              <button
                type="button"
                onClick={() => setQty(safeQty - 1)}
                disabled={safeQty <= 1}
                className="grid size-12 place-items-center disabled:text-rule"
                aria-label="Restar una unidad"
              >
                <Minus aria-hidden className="size-4" strokeWidth={1.6} />
              </button>
              <output aria-live="polite" className="w-10 text-center font-mono tabular">
                {safeQty}
              </output>
              <button
                type="button"
                onClick={() => setQty(safeQty + 1)}
                disabled={safeQty >= stock}
                className="grid size-12 place-items-center disabled:text-rule"
                aria-label="Sumar una unidad"
              >
                <Plus aria-hidden className="size-4" strokeWidth={1.6} />
              </button>
            </div>
            <button
              type="button"
              disabled={!onAddToCart}
              aria-describedby={onAddToCart ? undefined : "compra-pendiente"}
              onClick={() => onAddToCart?.({ productId: product.id, variantId: variant?.id, sku, quantity: safeQty })}
              className="min-h-12 flex-1 bg-ink px-6 text-[0.9375rem] font-medium text-paper hover:bg-copper-text disabled:cursor-not-allowed disabled:bg-stone"
            >
              Agregar al carrito
            </button>
            {!onAddToCart && (
              <p id="compra-pendiente" className="w-full text-[0.8125rem] text-stone">
                El carrito y el checkout simulado se habilitan en la próxima etapa de la demo.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-8 border-t border-ink pt-5">
            <p className="font-medium">Sin stock por el momento.</p>
            <p className="mt-1 text-[0.875rem] text-stone">
              {variants.length > 1 ? "Probá con otro acabado o consultá en el local." : "Consultá disponibilidad en el local."}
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
              className={`block w-16 border md:w-full ${i === index ? "border-ink" : "border-transparent hover:border-rule"}`}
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
          className="absolute top-3 right-3 flex min-h-10 items-center gap-2 border border-ink bg-paper px-3 text-[0.8125rem] hover:bg-ink hover:text-paper"
        >
          <Expand aria-hidden className="size-4" strokeWidth={1.6} /> Ampliar
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label={`Imagen ampliada de ${name}`}
        className="m-auto h-[min(92dvh,60rem)] max-h-none w-[min(96vw,48rem)] max-w-none bg-paper p-0"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-ink px-4 py-2">
            <p className="font-mono text-[0.75rem] text-stone">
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
