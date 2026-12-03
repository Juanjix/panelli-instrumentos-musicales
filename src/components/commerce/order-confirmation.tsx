"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import { formatARS } from "@/lib/format";
import { createLocalOrderRepository, ORDERS_STORAGE_KEY } from "@/repositories/orders";

const BUTTON = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 text-[0.9375rem] font-semibold transition-colors";

const dateFormat = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeStyle: "short",
});

function subscribe(onChange: () => void) {
  const handler = (e: StorageEvent) => e.key === ORDERS_STORAGE_KEY && onChange();
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

function readOrders(): string {
  try {
    return window.localStorage.getItem(ORDERS_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Read-only storage over one snapshot, so lookups go through the repository. */
function snapshotStorage(raw: string) {
  return { getItem: () => raw || null, setItem: () => {}, removeItem: () => {} };
}

/**
 * Read-only: it looks the order up and never creates one, so refreshing
 * this page cannot duplicate an order.
 */
export function OrderConfirmation() {
  const id = useSearchParams().get("pedido");
  // Raw stored string as the external snapshot; null while server rendering.
  const raw = useSyncExternalStore(subscribe, readOrders, () => null);
  const state = useMemo(() => {
    if (raw === null) return { status: "loading" } as const;
    const order = id ? createLocalOrderRepository(snapshotStorage(raw)).get(id) : null;
    return order ? ({ status: "found", order } as const) : ({ status: "missing" } as const);
  }, [raw, id]);

  if (state.status === "loading") {
    return (
      <div className="border-t border-ink py-10" aria-busy="true">
        <p className="text-muted">Buscando el pedido…</p>
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <div className="max-w-2xl border-t border-ink py-10" data-testid="order-missing">
        <h1 className="font-display font-bold text-h1">No encontramos ese pedido.</h1>
        <p className="mt-4 text-muted">
          El enlace no corresponde a un pedido de demostración guardado en este navegador. Los pedidos de la demo solo
          quedan en el navegador donde se hicieron.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/productos" className={`${BUTTON} bg-brand text-surface hover:bg-brand-deep`}>
            Ver el catálogo
          </Link>
          <Link href="/carrito" className={`${BUTTON} border border-ink hover:bg-tile`}>
            Ir al carrito
          </Link>
        </div>
      </div>
    );
  }

  const { order } = state;
  return (
    <div
      className="grid gap-10 border-t border-ink pt-8 pb-4 lg:grid-cols-12 lg:gap-x-10"
      data-testid="order-confirmation"
    >
      <div className="lg:col-span-7">
        <h1 className="font-display font-bold text-h1">Registramos tu pedido de prueba.</h1>
        <p className="mt-5 max-w-[52ch] leading-relaxed text-muted">
          Esto es una simulación: no se realizó ningún cobro, no se reservó stock y el local no recibió el pedido. Quedó
          guardado solo en este navegador.
        </p>
        <dl className="mt-8 grid max-w-lg grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-ink pt-5 text-[0.9375rem]">
          <dt className="text-muted">Número</dt>
          <dd className="tabular" data-testid="order-id">
            {order.id}
          </dd>
          <dt className="text-muted">Fecha</dt>
          <dd>{dateFormat.format(new Date(order.createdAt))}</dd>
          <dt className="text-muted">Estado</dt>
          <dd>Demostración, sin pago procesado</dd>
          <dt className="text-muted">Entrega</dt>
          <dd>{order.delivery.label}</dd>
          <dt className="text-muted">Pago</dt>
          <dd>{order.payment.label}: no se realizó ningún cobro</dd>
          <dt className="text-muted">Cliente</dt>
          <dd>{order.customer.name} (datos ficticios)</dd>
        </dl>
        <Link href="/productos" className={`${BUTTON} mt-10 bg-brand text-surface hover:bg-brand-deep`}>
          Seguir viendo el catálogo
          <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
        </Link>
      </div>
      <aside aria-labelledby="pedido-detalle" className="lg:col-span-5">
        <div className="border-t border-ink bg-tile p-5 sm:p-6">
          <h2 id="pedido-detalle" className="label text-muted">
            Detalle
          </h2>
          <ul className="mt-4 divide-y divide-line border-b border-line">
            {order.lines.map((l) => (
              <li key={l.sku} className="flex justify-between gap-4 py-3 text-[0.9375rem]">
                <div className="min-w-0">
                  <p>{l.name}</p>
                  <p className="text-[0.8125rem] text-muted">
                    {l.variantLabel ? `${l.variantLabel} · ` : ""}
                    <span className="whitespace-nowrap">
                      {l.quantity} × {formatARS(l.unitPrice)}
                    </span>{" "}
                    · <span className="whitespace-nowrap">SKU {l.sku}</span>
                  </p>
                </div>
                <p className="shrink-0 tabular">{formatARS(l.subtotal)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 text-[0.9375rem]">
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt>
              <dd className="tabular">{formatARS(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Envío (ilustrativo)</dt>
              <dd className="tabular">
                {order.shippingCost === 0 ? "Sin costo" : formatARS(order.shippingCost)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-ink pt-3 text-[1.0625rem] font-medium">
              <dt>Total</dt>
              <dd className="tabular" data-testid="order-total">
                {formatARS(order.total)}
              </dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
