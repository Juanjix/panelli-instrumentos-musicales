"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cartErrorMessage, resolveCart, type ResolvedLine, type SkuIndex } from "@/domain/cart";
import { formatARS } from "@/lib/format";
import { useCartStore } from "@/stores/cart-store";
import { useEffectiveCatalog } from "@/stores/use-effective-catalog";
import { ProductImage } from "@/components/media/product-image";

const BUTTON = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 text-[0.9375rem] font-semibold transition-colors";

/** Prices and stock come from the effective demo catalogue, never from the stored cart. */
export function CartView() {
  const { hydrated: catalogReady, skuIndex: index } = useEffectiveCatalog();
  const hydrated = useCartStore((s) => s.hydrated) && catalogReady;
  const lines = useCartStore((s) => s.lines);
  const [message, setMessage] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="border-t border-ink py-10" aria-busy="true">
        <p className="text-muted">Cargando tu carrito…</p>
      </div>
    );
  }

  const cart = resolveCart(lines, index);

  if (cart.lines.length === 0) {
    return (
      <div className="max-w-2xl border-t border-ink py-10" data-testid="cart-empty">
        <p className="font-display font-semibold text-h2">Tu carrito está vacío.</p>
        <p className="mt-4 text-muted">Cuando agregues instrumentos o accesorios desde su ficha, los vas a ver acá.</p>
        <Link href="/productos" className={`${BUTTON} mt-8 bg-brand text-surface hover:bg-brand-deep`}>
          Ver el catálogo
          <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 border-t border-ink pt-2 pb-4 lg:grid-cols-12 lg:gap-x-10">
      <section aria-labelledby="carrito-items" className="lg:col-span-8">
        <h2 id="carrito-items" className="sr-only">
          Productos en el carrito
        </h2>
        <div aria-live="polite" role="status" className="empty:hidden">
          {message && <p className="mt-4 rounded-lg border border-line bg-surface-raised px-3.5 py-2.5 text-[0.9375rem]">{message}</p>}
        </div>
        {cart.issues > 0 && (
          <p className="mt-4 rounded-lg border border-stock-low/40 bg-surface-raised px-3.5 py-2.5 text-[0.9375rem]" data-testid="cart-issues">
            Hay {cart.issues === 1 ? "un producto que necesita" : `${cart.issues} productos que necesitan`} un ajuste
            antes de continuar.
          </p>
        )}
        <ul className="divide-y divide-line" data-testid="cart-lines">
          {cart.lines.map((r) => (
            <CartRow key={r.line.sku} row={r} index={index} onMessage={setMessage} />
          ))}
        </ul>
        <div className="border-t border-ink pt-5">
          <Link
            href="/productos"
            className="inline-flex min-h-11 items-center gap-2 border-b border-red pb-0.5 text-[0.9375rem]"
          >
            Seguir comprando
            <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
          </Link>
        </div>
      </section>

      <aside aria-labelledby="carrito-resumen" className="lg:col-span-4">
        <div className="border-t border-ink bg-tile p-5 sm:p-6 lg:sticky lg:top-36 lg:mt-4">
          <h2 id="carrito-resumen" className="label text-muted">
            Resumen
          </h2>
          <dl className="mt-4 space-y-3 text-[0.9375rem]">
            <div className="flex justify-between gap-4">
              <dt>
                Subtotal{" "}
                <span className="text-muted">
                  ({cart.units} {cart.units === 1 ? "unidad" : "unidades"})
                </span>
              </dt>
              <dd className="tabular" data-testid="cart-subtotal">
                {formatARS(cart.subtotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 text-muted">
              <dt>Envío</dt>
              <dd className="text-right text-[0.8125rem]">Se elige en el checkout</dd>
            </div>
          </dl>
          {cart.ready ? (
            <Link href="/checkout" className={`${BUTTON} mt-6 w-full bg-brand text-surface hover:bg-brand-deep`}>
              Ir al checkout
              <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
            </Link>
          ) : (
            <>
              <button
                type="button"
                disabled
                aria-describedby="checkout-bloqueado"
                className={`${BUTTON} mt-6 w-full cursor-not-allowed bg-muted text-surface`}
              >
                Ir al checkout
              </button>
              <p id="checkout-bloqueado" className="mt-2 text-[0.8125rem] text-muted">
                Resolvé los productos marcados para continuar.
              </p>
            </>
          )}
          <p className="mt-4 text-[0.75rem] leading-relaxed text-muted">
            Precios y stock de demostración. No se procesan pagos.
          </p>
        </div>
      </aside>
    </div>
  );
}

function CartRow({
  row,
  index,
  onMessage,
}: {
  row: ResolvedLine;
  index: SkuIndex;
  onMessage: (m: string | null) => void;
}) {
  const { increment, decrement, setQuantity, remove } = useCartStore.getState();
  const { line, item, status } = row;
  const name = item ? `${item.brandName} ${item.model}` : "Producto no disponible";
  const run = (r: ReturnType<typeof increment>) => onMessage(r.ok ? null : cartErrorMessage(r.error));

  return (
    <li className="grid grid-cols-[5.5rem_1fr] gap-4 py-5 sm:grid-cols-[7rem_1fr] sm:gap-6" data-sku={line.sku}>
      <div>
        {item?.image ? (
          <Link href={`/productos/${item.slug}`} tabIndex={-1} aria-hidden>
            <ProductImage asset={item.image} sizes="112px" tag={false} decorative />
          </Link>
        ) : (
          <div className="aspect-[4/5] bg-tile" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
          <div className="min-w-0">
            {item ? (
              <>
                <p className="label text-muted">{item.brandName}</p>
                <h3 className="mt-1 font-display font-semibold text-[1.25rem] leading-tight">
                  <Link href={`/productos/${item.slug}`} className="hover:text-brand">
                    {item.model}
                  </Link>
                </h3>
                {item.variantLabel && (
                  <p className="mt-1 text-[0.875rem]">
                    <span className="text-muted">{item.variantKind}:</span> {item.variantLabel}
                  </p>
                )}
                <p className="mt-1 tabular text-[0.6875rem] text-muted">SKU {line.sku}</p>
              </>
            ) : (
              <>
                <h3 className="font-display font-semibold text-[1.25rem] leading-tight">{name}</h3>
                <p className="mt-1 tabular text-[0.6875rem] text-muted">SKU {line.sku}</p>
              </>
            )}
          </div>
          {item && (
            <p className="tabular text-[0.9375rem]">
              <span className="sr-only">Precio unitario </span>
              {formatARS(row.unitPrice)}
              <span className="text-[0.75rem] text-muted"> c/u</span>
            </p>
          )}
        </div>

        {status !== "ok" && (
          <p className="text-[0.8125rem] text-brand" data-testid="line-issue">
            {status === "unavailable" && "Ya no está en el catálogo de la demo. Quitalo para continuar."}
            {status === "out-of-stock" && "Se quedó sin stock. Quitalo para continuar."}
            {status === "exceeds-stock" && item && (
              <>
                Solo {item.stock === 1 ? "queda 1 unidad" : `quedan ${item.stock} unidades`}.{" "}
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => run(setQuantity(line.sku, item.stock, index))}
                >
                  Ajustar a {item.stock}
                </button>
              </>
            )}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex items-center gap-4">
            {item && status !== "out-of-stock" && (
              <div className="flex items-center border border-ink" role="group" aria-label={`Cantidad de ${name}`}>
                <button
                  type="button"
                  onClick={() => run(decrement(line.sku, index))}
                  disabled={line.quantity <= 1}
                  className="grid size-11 place-items-center disabled:text-line"
                  aria-label={`Restar una unidad de ${name}`}
                >
                  <Minus aria-hidden className="size-4" strokeWidth={1.6} />
                </button>
                <output className="w-9 text-center tabular" data-testid="line-qty">
                  {line.quantity}
                </output>
                <button
                  type="button"
                  onClick={() => run(increment(line.sku, index))}
                  disabled={line.quantity >= item.stock}
                  className="grid size-11 place-items-center disabled:text-line"
                  aria-label={`Sumar una unidad de ${name}`}
                >
                  <Plus aria-hidden className="size-4" strokeWidth={1.6} />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                remove(line.sku);
                onMessage(`Quitaste ${name} del carrito.`);
              }}
              className="min-h-11 text-[0.8125rem] text-muted underline underline-offset-2 hover:text-ink"
            >
              Quitar<span className="sr-only"> {name}</span>
            </button>
          </div>
          {item && status === "ok" && (
            <p className="tabular text-[1rem]" data-testid="line-subtotal">
              <span className="sr-only">Subtotal </span>
              {formatARS(row.subtotal)}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
