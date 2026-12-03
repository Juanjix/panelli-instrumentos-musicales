"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatARS } from "@/lib/format";
import { LOW_STOCK } from "@/domain/catalog";
import { useCatalogStore } from "@/stores/catalog-store";
import { useDemoOrders } from "@/stores/orders-store";
import { AdminTitle, Loading, TD, TH } from "./ui";

const dateFmt = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

export function Dashboard() {
  const hydrated = useCatalogStore((s) => s.hydrated);
  const published = useCatalogStore((s) => s.published);
  const skuIndex = useCatalogStore((s) => s.skuIndex);
  const dropped = useCatalogStore((s) => s.dropped);
  const orders = useDemoOrders();
  if (!hydrated || !orders) return <Loading />;

  const skus = Object.values(skuIndex);
  const low = skus.filter((s) => s.stock > 0 && s.stock <= LOW_STOCK);
  const out = skus.filter((s) => s.stock <= 0);
  const orderValue = orders.reduce((sum, o) => sum + o.total, 0);
  const metrics = [
    { label: "Productos publicados", value: String(published.length), href: "/admin/productos" },
    { label: "SKU vendibles", value: String(skus.length), href: "/admin/inventario" },
    { label: "SKU con stock bajo", value: String(low.length), href: "/admin/inventario?stock=low" },
    { label: "SKU sin stock", value: String(out.length), href: "/admin/inventario?stock=out" },
    { label: "Pedidos de demostración", value: String(orders.length), href: "/admin/pedidos" },
    { label: "Valor simulado de pedidos", value: formatARS(orderValue), href: "/admin/pedidos", note: "No es facturación real" },
  ];
  const alerts = [...out, ...low].slice(0, 8);

  return (
    <div>
      <AdminTitle
        title="Resumen"
        description="Datos calculados en vivo a partir del catálogo de la demo y de los pedidos simulados guardados en este navegador."
        actions={
          <>
            <Link href="/admin/productos/nuevo" className="inline-flex min-h-11 items-center bg-ink px-5 text-[0.9375rem] font-medium text-paper hover:bg-copper-text">
              Nuevo producto
            </Link>
            <Link href="/admin/importar" className="inline-flex min-h-11 items-center border border-ink px-5 text-[0.9375rem] hover:bg-ivory">
              Importar planilla
            </Link>
          </>
        }
      />
      {dropped > 0 && (
        <p className="mb-6 border-l-2 border-copper-text py-1 pl-3 text-[0.875rem]" role="status" data-testid="dropped-notice">
          Se descartaron {dropped} registros guardados que no eran válidos. El resto del catálogo se cargó normalmente.
        </p>
      )}
      <dl className="grid grid-cols-2 border-t border-l border-rule sm:grid-cols-3 xl:grid-cols-6" data-testid="metrics">
        {metrics.map((m) => (
          <div key={m.label} className="border-r border-b border-rule">
            <Link href={m.href} className="block h-full p-4 hover:bg-ivory">
              <dt className="label text-stone">{m.label}</dt>
              <dd className="mt-3 font-mono text-[1.5rem] leading-none tabular" data-metric={m.label}>
                {m.value}
              </dd>
              {m.note && <p className="mt-2 text-[0.75rem] text-stone">{m.note}</p>}
            </Link>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 [&>*]:min-w-0">
        <section aria-labelledby="recientes" className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="recientes" className="font-serif text-[1.5rem]">
              Últimos pedidos de demostración
            </h2>
            <Link href="/admin/pedidos" className="text-[0.875rem] underline underline-offset-4">
              Ver todos
            </Link>
          </div>
          {orders.length === 0 ? (
            <div className="mt-4 border-t border-ink py-8">
              <p>Todavía no hay pedidos en este navegador.</p>
              <p className="mt-1 text-[0.875rem] text-stone">Hacé una compra simulada en la tienda y vas a verla acá.</p>
              <Link href="/productos" className="mt-4 inline-flex min-h-11 items-center gap-2 border-b border-copper text-[0.9375rem]">
                Ir a la tienda <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
              </Link>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[32rem] border-collapse text-[0.875rem]">
                <thead>
                  <tr>
                    <th className={TH}>Pedido</th>
                    <th className={TH}>Fecha</th>
                    <th className={`${TH} text-right`}>Unidades</th>
                    <th className={`${TH} text-right`}>Total simulado</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((o) => (
                    <tr key={o.id}>
                      <td className={TD}>
                        <Link href={`/admin/pedidos/${o.id}`} className="font-mono underline underline-offset-2">
                          {o.id}
                        </Link>
                      </td>
                      <td className={TD}>{dateFmt.format(new Date(o.createdAt))}</td>
                      <td className={`${TD} text-right font-mono tabular`}>{o.units}</td>
                      <td className={`${TD} text-right font-mono tabular`}>{formatARS(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="alertas" className="lg:col-span-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="alertas" className="font-serif text-[1.5rem]">
              Alertas de inventario
            </h2>
            <Link href="/admin/inventario?stock=low" className="text-[0.875rem] underline underline-offset-4">
              Ir a inventario
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="mt-4 border-t border-ink py-8 text-stone">No hay SKU publicados con stock bajo o sin stock.</p>
          ) : (
            <ul className="mt-4 divide-y divide-rule border-y border-ink text-[0.875rem]">
              {alerts.map((s) => (
                <li key={s.sku} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate">
                      {s.brandName} {s.model}
                      {s.variantLabel ? ` · ${s.variantLabel}` : ""}
                    </span>
                    <span className="font-mono text-[0.75rem] text-stone">{s.sku}</span>
                  </span>
                  <span className={`shrink-0 font-mono tabular ${s.stock <= 0 ? "text-copper-text" : ""}`}>
                    {s.stock <= 0 ? "Sin stock" : `${s.stock} u.`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[0.75rem] text-stone">
            Bajo: {LOW_STOCK} unidades o menos. La demo no descuenta stock con los pedidos simulados.
          </p>
        </section>
      </div>
    </div>
  );
}
