"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { normalize } from "@/lib/catalog";
import { formatARS } from "@/lib/format";
import {
  LOW_STOCK,
  applySkuChanges,
  isPrice,
  isStock,
  publicationOf,
  upsertOverlay,
  type SkuChange,
  type StockLevelFilter,
} from "@/domain/catalog";
import type { Publication } from "@/domain/types";
import { useCatalogStore } from "@/stores/catalog-store";
import { AdminTitle, BTN_PRIMARY, BTN_SECONDARY, INPUT, Loading, PublicationBadge, SELECT, TD, TH } from "./ui";

interface Row {
  sku: string;
  productId: string;
  product: string;
  variant?: string;
  price: number;
  stock: number;
  publication: Publication;
}

type Edit = { price?: string; stock?: string };
const PAGE = 50;
const int = (s: string) => (/^\d{1,15}$/.test(s.trim()) ? Number(s.trim()) : Number.NaN);

export function Inventory() {
  const params = useSearchParams();
  const hydrated = useCatalogStore((s) => s.hydrated);
  const all = useCatalogStore((s) => s.all);
  const overlay = useCatalogStore((s) => s.overlay);
  const commit = useCatalogStore((s) => s.commit);
  const initial = params.get("stock");
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<StockLevelFilter>(initial === "low" || initial === "out" ? initial : "all");
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStock, setBulkStock] = useState("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const busy = useRef(false);

  const rows = useMemo<Row[]>(
    () =>
      all.flatMap((p) =>
        p.variants?.length
          ? p.variants.map((v) => ({
              sku: v.sku,
              productId: p.id,
              product: p.name,
              variant: v.label,
              price: v.price,
              stock: v.stock,
              publication: publicationOf(p),
            }))
          : [{ sku: p.sku, productId: p.id, product: p.name, price: p.price, stock: p.stock, publication: publicationOf(p) }],
      ),
    [all],
  );

  const filtered = useMemo(() => {
    const needle = normalize(q);
    return rows.filter((r) => {
      if (needle && !needle.split(" ").every((t) => normalize(`${r.product} ${r.variant ?? ""} ${r.sku}`).includes(t))) return false;
      if (level === "out" && r.stock > 0) return false;
      if (level === "low" && (r.stock <= 0 || r.stock > LOW_STOCK)) return false;
      if (level === "in" && r.stock <= 0) return false;
      return true;
    });
  }, [rows, q, level]);

  if (!hydrated) return <Loading />;

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE, current * PAGE);
  const bySku = new Map(rows.map((r) => [r.sku, r]));

  // Pending changes that differ from the catalogue, validated.
  const pending: { change: SkuChange; error?: string }[] = Object.entries(edits).flatMap(([sku, e]) => {
    const row = bySku.get(sku);
    if (!row) return [];
    const change: SkuChange = { sku };
    let error: string | undefined;
    if (e.price !== undefined && e.price !== String(row.price)) {
      const n = int(e.price);
      if (!isPrice(n)) error = "Precio inválido";
      else change.price = n;
    }
    if (e.stock !== undefined && e.stock !== String(row.stock)) {
      const n = int(e.stock);
      if (!isStock(n)) error = "Stock inválido";
      else change.stock = n;
    }
    return change.price !== undefined || change.stock !== undefined || error ? [{ change, error }] : [];
  });
  const invalid = pending.filter((p) => p.error);

  function save() {
    if (busy.current || pending.length === 0 || invalid.length) return;
    busy.current = true;
    const changed = applySkuChanges(all, pending.map((p) => p.change));
    const result = commit(upsertOverlay(overlay, changed));
    busy.current = false;
    if (result.ok) {
      setEdits({});
      setSelected(new Set());
      setMessage({ ok: true, text: `Guardamos ${pending.length} ${pending.length === 1 ? "cambio" : "cambios"}. La tienda ya usa los nuevos precios y stock.` });
    } else {
      setMessage({ ok: false, text: result.error });
    }
  }

  function applyBulk() {
    const n = int(bulkStock);
    if (!isStock(n) || selected.size === 0) {
      setMessage({ ok: false, text: "Ingresá un stock entero (0 o más) y elegí al menos un SKU." });
      return;
    }
    setEdits((prev) => {
      const next = { ...prev };
      for (const sku of selected) next[sku] = { ...next[sku], stock: String(n) };
      return next;
    });
    setMessage({ ok: true, text: `Stock ${n} preparado para ${selected.size} SKU. Revisá y guardá los cambios.` });
  }

  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.has(r.sku));

  return (
    <div>
      <AdminTitle
        title="Inventario"
        description={`Precio y stock por SKU vendible. Stock bajo: ${LOW_STOCK} unidades o menos. La demo no reserva ni descuenta stock con los pedidos simulados.`}
        actions={
          <button type="button" onClick={save} disabled={pending.length === 0 || invalid.length > 0} className={BTN_PRIMARY}>
            Guardar cambios{pending.length ? ` (${pending.length})` : ""}
          </button>
        }
      />
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor="i-q" className="sr-only">
            Buscar SKU o producto
          </label>
          <input id="i-q" type="search" className={INPUT} value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="Buscar por SKU o producto" />
        </div>
        <div>
          <label htmlFor="i-level" className="sr-only">
            Filtrar por stock
          </label>
          <select id="i-level" className={SELECT} value={level} onChange={(e) => (setLevel(e.target.value as StockLevelFilter), setPage(1))}>
            <option value="all">Todos los SKU</option>
            <option value="in">Con stock</option>
            <option value="low">Stock bajo</option>
            <option value="out">Sin stock</option>
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3 border-y border-rule py-3">
        <p className="mr-auto text-[0.875rem]">
          <span className="font-mono tabular">{filtered.length}</span> SKU · {selected.size} seleccionados
        </p>
        <div>
          <label htmlFor="i-bulk" className="mb-1 block text-[0.75rem] text-stone">
            Fijar stock de los seleccionados
          </label>
          <div className="flex gap-2">
            <input id="i-bulk" inputMode="numeric" className={`${INPUT} w-24 font-mono`} value={bulkStock} onChange={(e) => setBulkStock(e.target.value)} />
            <button type="button" onClick={applyBulk} className={BTN_SECONDARY}>
              Aplicar
            </button>
          </div>
        </div>
      </div>

      <div role="status" aria-live="polite" className="empty:hidden">
        {message && (
          <p className={`mt-4 border-l-2 py-1 pl-3 text-[0.875rem] ${message.ok ? "border-ink" : "border-copper-text"}`} data-testid="inventory-message">
            {message.text}
          </p>
        )}
      </div>
      {invalid.length > 0 && (
        <p className="mt-3 text-[0.875rem] text-copper-text">Corregí {invalid.length} valores inválidos antes de guardar.</p>
      )}

      {filtered.length === 0 ? (
        <p className="border-b border-rule py-10 text-stone">No hay SKU con estos filtros.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-[0.875rem]" data-testid="inventory-table">
            <thead>
              <tr>
                <th className={`${TH} w-10`}>
                  <input
                    type="checkbox"
                    className="size-4 accent-ink"
                    aria-label="Seleccionar los SKU de esta página"
                    checked={allVisibleSelected}
                    onChange={() =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        for (const r of visible) {
                          if (allVisibleSelected) next.delete(r.sku);
                          else next.add(r.sku);
                        }
                        return next;
                      })
                    }
                  />
                </th>
                <th className={TH}>SKU</th>
                <th className={TH}>Producto</th>
                <th className={TH}>Estado</th>
                <th className={`${TH} w-40`}>Precio (ARS)</th>
                <th className={`${TH} w-28`}>Stock</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const e = edits[r.sku] ?? {};
                const priceVal = e.price ?? String(r.price);
                const stockVal = e.stock ?? String(r.stock);
                const priceBad = !isPrice(int(priceVal));
                const stockBad = !isStock(int(stockVal));
                const dirty = priceVal !== String(r.price) || stockVal !== String(r.stock);
                return (
                  <tr key={r.sku} data-sku={r.sku} className={dirty ? "bg-ivory" : ""}>
                    <td className={TD}>
                      <input
                        type="checkbox"
                        className="size-4 accent-ink"
                        aria-label={`Seleccionar ${r.sku}`}
                        checked={selected.has(r.sku)}
                        onChange={() =>
                          setSelected((prev) => {
                            const next = new Set(prev);
                            if (next.has(r.sku)) next.delete(r.sku);
                            else next.add(r.sku);
                            return next;
                          })
                        }
                      />
                    </td>
                    <td className={`${TD} font-mono text-[0.75rem] whitespace-nowrap`}>{r.sku}</td>
                    <td className={TD}>
                      <Link href={`/admin/productos/${r.productId}`} className="hover:text-copper-text">
                        {r.product}
                      </Link>
                      {r.variant && <span className="block text-[0.75rem] text-stone">{r.variant}</span>}
                    </td>
                    <td className={TD}>
                      <PublicationBadge value={r.publication} />
                    </td>
                    <td className={TD}>
                      <input
                        aria-label={`Precio de ${r.sku}`}
                        inputMode="numeric"
                        className={`${INPUT} min-h-9 font-mono`}
                        value={priceVal}
                        aria-invalid={priceBad || undefined}
                        onChange={(ev) => setEdits((prev) => ({ ...prev, [r.sku]: { ...prev[r.sku], price: ev.target.value } }))}
                      />
                      {!priceBad && priceVal !== String(r.price) && (
                        <span className="mt-0.5 block text-[0.6875rem] text-stone">antes {formatARS(r.price)}</span>
                      )}
                    </td>
                    <td className={TD}>
                      <input
                        aria-label={`Stock de ${r.sku}`}
                        inputMode="numeric"
                        className={`${INPUT} min-h-9 font-mono ${!stockBad && int(stockVal) <= LOW_STOCK ? "text-copper-text" : ""}`}
                        value={stockVal}
                        aria-invalid={stockBad || undefined}
                        onChange={(ev) => setEdits((prev) => ({ ...prev, [r.sku]: { ...prev[r.sku], stock: ev.target.value } }))}
                      />
                      {!stockBad && stockVal !== String(r.stock) && (
                        <span className="mt-0.5 block text-[0.6875rem] text-stone">antes {r.stock}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Páginas de inventario" className="mt-4 flex items-center justify-between text-[0.875rem]">
          <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} className="min-h-11 underline underline-offset-4 disabled:text-rule disabled:no-underline">
            Anterior
          </button>
          <span className="font-mono text-stone tabular">
            Página {current} de {pages}
          </span>
          <button type="button" disabled={current >= pages} onClick={() => setPage(current + 1)} className="min-h-11 underline underline-offset-4 disabled:text-rule disabled:no-underline">
            Siguiente
          </button>
        </nav>
      )}
    </div>
  );
}
