"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  deliveryMethods,
  demoCustomer,
  paymentMethods,
  type DeliveryMethodId,
  type PaymentMethodId,
} from "@/config/commerce";
import { resolveCart } from "@/domain/cart";
import { buildDemoOrder, newOrderId, quoteCart } from "@/domain/order";
import { formatARS } from "@/lib/format";
import { getOrderRepository } from "@/repositories/orders";
import { useCartStore } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";
import { useEffectiveCatalog } from "@/stores/use-effective-catalog";

const BUTTON = "inline-flex min-h-12 items-center justify-center gap-2 px-6 text-[0.9375rem] font-medium";

export function CheckoutView() {
  const router = useRouter();
  const { hydrated: catalogReady, skuIndex: index } = useEffectiveCatalog();
  const hydrated = useCartStore((s) => s.hydrated) && catalogReady;
  const lines = useCartStore((s) => s.lines);
  const clear = useCartStore((s) => s.clear);
  const [delivery, setDelivery] = useState<DeliveryMethodId>("retiro");
  const [payment, setPayment] = useState<PaymentMethodId>("mercado-pago");
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  /** One key per checkout attempt: repeated submits resolve to the same order. */
  const checkoutKey = useRef<string | null>(null);
  const busy = useRef(false);

  if (!hydrated) {
    return (
      <div className="border-t border-ink py-10" aria-busy="true">
        <p className="text-stone">Cargando tu carrito…</p>
      </div>
    );
  }

  if (placing) {
    return (
      <div className="border-t border-ink py-10" aria-busy="true" role="status">
        <p className="text-stone">Registrando el pedido de demostración…</p>
      </div>
    );
  }

  const cart = resolveCart(lines, index);
  if (cart.lines.length === 0) {
    return (
      <div className="max-w-2xl border-t border-ink py-10" data-testid="checkout-empty">
        <p className="font-serif text-h2">No hay nada para confirmar.</p>
        <p className="mt-4 text-stone">
          Tu carrito está vacío. Sumá productos desde el catálogo para simular una compra.
        </p>
        <Link href="/productos" className={`${BUTTON} mt-8 bg-ink text-paper hover:bg-copper-text`}>
          Ver el catálogo
          <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
        </Link>
      </div>
    );
  }
  if (!cart.ready) {
    return (
      <div className="max-w-2xl border-t border-ink py-10" data-testid="checkout-issues">
        <p className="font-serif text-h2">Revisá tu carrito antes de seguir.</p>
        <p className="mt-4 text-stone">Algún producto cambió de stock o ya no está disponible.</p>
        <Link href="/carrito" className={`${BUTTON} mt-8 bg-ink text-paper hover:bg-copper-text`}>
          Volver al carrito
        </Link>
      </div>
    );
  }

  const selectedDelivery = deliveryMethods.find((d) => d.id === delivery)!;
  const selectedPayment = paymentMethods.find((p) => p.id === payment)!;
  const total = cart.subtotal + selectedDelivery.cost;

  function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setError(null);

    // Revalidate against the current catalogue, never the stored values.
    const quote = quoteCart(useCartStore.getState().lines, useCatalogStore.getState().skuIndex, delivery);
    if (!quote.ok) {
      busy.current = false;
      setError(
        quote.reason === "empty"
          ? "Tu carrito está vacío."
          : "Algún producto cambió de stock. Revisá el carrito antes de confirmar.",
      );
      return;
    }
    const repo = getOrderRepository();
    if (!repo) {
      busy.current = false;
      setError("No pudimos guardar el pedido de demostración en este navegador. Tu carrito sigue intacto.");
      return;
    }
    checkoutKey.current ??= `chk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    const now = new Date();
    const order = buildDemoOrder(quote.quote, payment, {
      id: newOrderId(now),
      checkoutKey: checkoutKey.current,
      createdAt: now.toISOString(),
    });
    let saved;
    try {
      saved = repo.create(order).order;
    } catch {
      busy.current = false;
      setError("No pudimos guardar el pedido de demostración en este navegador. Tu carrito sigue intacto.");
      return;
    }
    // Only after the order exists: clear the cart and leave the form.
    setPlacing(true);
    clear();
    router.replace(`/checkout/confirmacion?pedido=${encodeURIComponent(saved.id)}`);
  }

  return (
    <form
      onSubmit={confirm}
      className="grid gap-10 border-t border-ink pt-6 pb-4 lg:grid-cols-12 lg:gap-x-10"
      noValidate
    >
      <div className="space-y-10 lg:col-span-7">
        <section aria-labelledby="paso-datos">
          <h2 id="paso-datos" className="flex items-baseline gap-3 font-serif text-[1.5rem]">
            <span className="font-mono text-[0.75rem] text-stone">01</span> Tus datos
          </h2>
          <div className="mt-4 border-l-2 border-rule pl-4">
            <p className="font-medium">{demoCustomer.name}</p>
            <p className="mt-1 text-[0.875rem] leading-relaxed text-stone">{demoCustomer.note}</p>
          </div>
        </section>

        <fieldset>
          <legend className="flex items-baseline gap-3 font-serif text-[1.5rem]">
            <span className="font-mono text-[0.75rem] text-stone">02</span> Entrega
          </legend>
          <div className="mt-4 divide-y divide-rule border-y border-rule">
            {deliveryMethods.map((d) => (
              <Choice
                key={d.id}
                name="entrega"
                value={d.id}
                checked={delivery === d.id}
                onChange={() => setDelivery(d.id)}
                label={d.label}
                description={d.description}
                aside={d.cost === 0 ? "Sin costo" : formatARS(d.cost)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="flex items-baseline gap-3 font-serif text-[1.5rem]">
            <span className="font-mono text-[0.75rem] text-stone">03</span> Pago
          </legend>
          <div className="mt-4 divide-y divide-rule border-y border-rule">
            {paymentMethods.map((p) => (
              <Choice
                key={p.id}
                name="pago"
                value={p.id}
                checked={payment === p.id}
                onChange={() => setPayment(p.id)}
                label={p.label}
                description={p.description}
              />
            ))}
          </div>
          <p className="mt-3 text-[0.8125rem] text-stone">
            No te vamos a pedir tarjeta, CVV, documento ni datos bancarios. Ningún pago se procesa.
          </p>
        </fieldset>
      </div>

      <aside aria-labelledby="checkout-resumen" className="lg:col-span-5">
        <div className="border-t border-ink bg-ivory p-5 sm:p-6 lg:sticky lg:top-36">
          <h2 id="checkout-resumen" className="label text-stone">
            Tu pedido
          </h2>
          <ul className="mt-4 divide-y divide-rule border-b border-rule" data-testid="checkout-lines">
            {cart.lines.map(({ line, item, subtotal }) => (
              <li key={line.sku} className="flex justify-between gap-4 py-3 text-[0.9375rem]">
                <div className="min-w-0">
                  <p>
                    {item!.brandName} {item!.model}
                  </p>
                  <p className="text-[0.8125rem] text-stone">
                    {item!.variantLabel ? `${item!.variantLabel} · ` : ""}
                    <span className="whitespace-nowrap">
                      {line.quantity} × {formatARS(item!.price)}
                    </span>
                  </p>
                </div>
                <p className="shrink-0 font-mono tabular">{formatARS(subtotal)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 text-[0.9375rem]">
            <Row label="Subtotal" value={formatARS(cart.subtotal)} />
            <Row
              label="Envío (ilustrativo)"
              value={selectedDelivery.cost === 0 ? "Sin costo" : formatARS(selectedDelivery.cost)}
              testId="checkout-shipping"
            />
            <div className="flex justify-between gap-4 border-t border-ink pt-3 text-[1.0625rem] font-medium">
              <dt>Total</dt>
              <dd className="font-mono tabular" data-testid="checkout-total">
                {formatARS(total)}
              </dd>
            </div>
          </dl>
          <dl className="mt-4 space-y-1 text-[0.8125rem] text-stone">
            <div className="flex gap-2">
              <dt>Entrega:</dt>
              <dd className="text-ink">{selectedDelivery.label}</dd>
            </div>
            <div className="flex gap-2">
              <dt>Pago:</dt>
              <dd className="text-ink">{selectedPayment.label}</dd>
            </div>
          </dl>
          <div role="alert" className="empty:hidden">
            {error && <p className="mt-4 border-l-2 border-copper-text py-1 pl-3 text-[0.875rem]">{error}</p>}
          </div>
          <button type="submit" className={`${BUTTON} mt-6 w-full bg-ink text-paper hover:bg-copper-text`}>
            Confirmar pedido de demostración
          </button>
          <p className="mt-3 text-[0.75rem] leading-relaxed text-stone">
            Es una simulación: no se cobra nada, no se reserva stock y el pedido no llega al local.
          </p>
        </div>
      </aside>
    </form>
  );
}

function Row({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="font-mono tabular" data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}

function Choice(props: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  description: string;
  aside?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-4 py-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-copper-text">
      <input
        type="radio"
        name={props.name}
        value={props.value}
        checked={props.checked}
        onChange={props.onChange}
        className="mt-1 size-4 shrink-0 accent-ink"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{props.label}</span>
        <span className="mt-0.5 block text-[0.8125rem] leading-relaxed text-stone">{props.description}</span>
      </span>
      {props.aside && <span className="shrink-0 font-mono text-[0.875rem] tabular">{props.aside}</span>}
    </label>
  );
}
