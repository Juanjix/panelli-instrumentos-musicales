"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { deliveryMethods, paymentMethods } from "@/config/commerce";
import { formatARS } from "@/lib/format";
import { useDemoOrders } from "@/stores/orders-store";
import { AdminTitle, INPUT, Loading, SELECT, TD, TH } from "./ui";

const dateFmt = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });
const longDate = new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeStyle: "short" });

const STATUS = "Demostración · sin cobro";

export function OrderList() {
  const orders = useDemoOrders();
  const [q, setQ] = useState("");
  const [delivery, setDelivery] = useState("");
  const [payment, setPayment] = useState("");
  const filtered = useMemo(
    () =>
      (orders ?? []).filter((o) => {
        const needle = q.trim().toUpperCase();
        if (needle && !o.id.includes(needle) && !o.lines.some((l) => l.sku.toUpperCase().includes(needle) || l.name.toUpperCase().includes(needle)))
          return false;
        if (delivery && o.delivery.method !== delivery) return false;
        if (payment && o.payment.method !== payment) return false;
        return true;
      }),
    [orders, q, delivery, payment],
  );
  if (!orders) return <Loading />;
  const total = filtered.reduce((s, o) => s + o.total, 0);

  return (
    <div>
      <AdminTitle
        title="Pedidos de demostración"
        description="Pedidos creados en el checkout simulado de este navegador. Ninguno implica un cobro, una reserva de stock ni un envío real."
      />
      {orders.length === 0 ? (
        <div className="border-b border-rule py-10">
          <p>Todavía no hay pedidos de demostración en este navegador.</p>
          <Link href="/productos" className="mt-4 inline-flex min-h-11 items-center border-b border-copper text-[0.9375rem]">
            Hacer una compra simulada en la tienda
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
            <div>
              <label htmlFor="o-q" className="sr-only">
                Buscar pedido
              </label>
              <input id="o-q" type="search" className={INPUT} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por número, producto o SKU" />
            </div>
            <div>
              <label htmlFor="o-del" className="sr-only">
                Entrega
              </label>
              <select id="o-del" className={SELECT} value={delivery} onChange={(e) => setDelivery(e.target.value)}>
                <option value="">Todas las entregas</option>
                {deliveryMethods.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="o-pay" className="sr-only">
                Pago
              </label>
              <select id="o-pay" className={SELECT} value={payment} onChange={(e) => setPayment(e.target.value)}>
                <option value="">Todos los pagos</option>
                {paymentMethods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-4 border-b border-rule pb-3 text-[0.875rem]">
            <span className="font-mono tabular">{filtered.length}</span> pedidos · valor simulado{" "}
            <span className="font-mono tabular">{formatARS(total)}</span>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-[0.875rem]" data-testid="orders-table">
              <thead>
                <tr>
                  <th className={TH}>Pedido</th>
                  <th className={TH}>Fecha</th>
                  <th className={`${TH} text-right`}>Unidades</th>
                  <th className={`${TH} text-right`}>Total</th>
                  <th className={TH}>Entrega</th>
                  <th className={TH}>Pago simulado</th>
                  <th className={TH}>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td className={TD}>
                      <Link href={`/admin/pedidos/${o.id}`} className="font-mono underline underline-offset-2">
                        {o.id}
                      </Link>
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>{dateFmt.format(new Date(o.createdAt))}</td>
                    <td className={`${TD} text-right font-mono tabular`}>{o.units}</td>
                    <td className={`${TD} text-right font-mono tabular whitespace-nowrap`}>{formatARS(o.total)}</td>
                    <td className={TD}>{o.delivery.label}</td>
                    <td className={TD}>{o.payment.label}</td>
                    <td className={`${TD} text-stone`}>{STATUS}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && <p className="py-8 text-stone">No hay pedidos con estos filtros.</p>}
        </>
      )}
    </div>
  );
}

/** Shows the stored snapshot as created: later catalogue changes never alter it. */
export function OrderDetail({ orderId }: { orderId: string }) {
  const orders = useDemoOrders();
  if (!orders) return <Loading />;
  const order = orders.find((o) => o.id === orderId);
  if (!order) {
    return (
      <div className="py-10" data-testid="admin-order-missing">
        <h1 className="font-serif text-[2rem]">No encontramos ese pedido.</h1>
        <p className="mt-2 text-stone">No está guardado en este navegador o el registro no era válido.</p>
        <Link href="/admin/pedidos" className="mt-6 inline-flex min-h-11 items-center underline underline-offset-4">
          Volver a pedidos
        </Link>
      </div>
    );
  }
  return (
    <div data-testid="admin-order">
      <AdminTitle title={`Pedido ${order.id}`} description="Copia fija del pedido al momento de confirmarlo. Pago simulado: no se cobró nada." />
      <div className="grid gap-10 lg:grid-cols-12 [&>*]:min-w-0">
        <div className="overflow-x-auto lg:col-span-8">
          <table className="w-full min-w-[36rem] border-collapse text-[0.875rem]">
            <thead>
              <tr>
                <th className={TH}>Producto</th>
                <th className={TH}>SKU</th>
                <th className={`${TH} text-right`}>Cant.</th>
                <th className={`${TH} text-right`}>Precio unitario</th>
                <th className={`${TH} text-right`}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((l) => (
                <tr key={l.sku} data-sku={l.sku}>
                  <td className={TD}>
                    {l.name}
                    {l.variantLabel && <span className="block text-[0.75rem] text-stone">{l.variantLabel}</span>}
                  </td>
                  <td className={`${TD} font-mono text-[0.75rem]`}>{l.sku}</td>
                  <td className={`${TD} text-right font-mono tabular`}>{l.quantity}</td>
                  <td className={`${TD} text-right font-mono tabular whitespace-nowrap`} data-testid="order-unit-price">
                    {formatARS(l.unitPrice)}
                  </td>
                  <td className={`${TD} text-right font-mono tabular whitespace-nowrap`}>{formatARS(l.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="text-[0.9375rem]">
              <tr>
                <td colSpan={4} className="px-3 pt-3 text-right">
                  Subtotal
                </td>
                <td className="px-3 pt-3 text-right font-mono tabular">{formatARS(order.subtotal)}</td>
              </tr>
              <tr>
                <td colSpan={4} className="px-3 pt-1 text-right">
                  Envío (ilustrativo)
                </td>
                <td className="px-3 pt-1 text-right font-mono tabular">{order.shippingCost === 0 ? "Sin costo" : formatARS(order.shippingCost)}</td>
              </tr>
              <tr className="font-medium">
                <td colSpan={4} className="px-3 pt-2 text-right">
                  Total simulado
                </td>
                <td className="px-3 pt-2 text-right font-mono tabular" data-testid="admin-order-total">
                  {formatARS(order.total)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-6 gap-y-2 border-t border-ink pt-4 text-[0.9375rem] lg:col-span-4">
          <dt className="text-stone">Fecha</dt>
          <dd>{longDate.format(new Date(order.createdAt))}</dd>
          <dt className="text-stone">Estado</dt>
          <dd>{STATUS}</dd>
          <dt className="text-stone">Entrega</dt>
          <dd>{order.delivery.label}</dd>
          <dt className="text-stone">Pago</dt>
          <dd>{order.payment.label}. No se realizó ningún cobro.</dd>
          <dt className="text-stone">Cliente</dt>
          <dd>{order.customer.name} (datos ficticios)</dd>
          <dt className="text-stone">Unidades</dt>
          <dd className="font-mono tabular">{order.units}</dd>
        </dl>
      </div>
      <Link href="/admin/pedidos" className="mt-10 inline-flex min-h-11 items-center underline underline-offset-4">
        Volver a pedidos
      </Link>
    </div>
  );
}
