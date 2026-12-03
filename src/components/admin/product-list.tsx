"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { normalize } from "@/lib/catalog";
import { formatARS, totalStock } from "@/lib/format";
import { LOW_STOCK, publicationOf, skusOf, upsertOverlay, type StockLevelFilter } from "@/domain/catalog";
import type { Product, Publication } from "@/domain/types";
import { brandName, taxonomy, useCatalogStore } from "@/stores/catalog-store";
import { ProductImage } from "@/components/media/product-image";
import { AdminTitle, INPUT, Loading, PublicationBadge, SELECT, StockCell, TD, TH } from "./ui";

type Sort = "nombre" | "precio-asc" | "precio-desc" | "stock-asc" | "recientes";
const PAGE = 50;

export function ProductList() {
  const hydrated = useCatalogStore((s) => s.hydrated);
  const all = useCatalogStore((s) => s.all);
  const overlay = useCatalogStore((s) => s.overlay);
  const commit = useCatalogStore((s) => s.commit);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [stock, setStock] = useState<StockLevelFilter>("all");
  const [pub, setPub] = useState<"" | Publication>("");
  const [sort, setSort] = useState<Sort>("nombre");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);

  const rows = useMemo(() => {
    const needle = normalize(q);
    const list = all.filter((p) => {
      if (needle) {
        const hay = normalize(`${p.name} ${p.model} ${skusOf(p).join(" ")}`);
        if (!needle.split(" ").every((t) => hay.includes(t))) return false;
      }
      if (category && p.category !== category) return false;
      if (brand && p.brandSlug !== brand) return false;
      if (pub && publicationOf(p) !== pub) return false;
      const s = totalStock(p);
      if (stock === "out" && s > 0) return false;
      if (stock === "low" && (s <= 0 || s > LOW_STOCK)) return false;
      if (stock === "in" && s <= 0) return false;
      return true;
    });
    const by: Record<Sort, (a: Product, b: Product) => number> = {
      nombre: (a, b) => a.name.localeCompare(b.name, "es"),
      "precio-asc": (a, b) => a.price - b.price,
      "precio-desc": (a, b) => b.price - a.price,
      "stock-asc": (a, b) => totalStock(a) - totalStock(b),
      recientes: (a, b) => b.addedAt.localeCompare(a.addedAt),
    };
    return list.sort(by[sort]);
  }, [all, q, category, brand, pub, stock, sort]);

  if (!hydrated) return <Loading />;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE, current * PAGE);
  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };

  function setPublication(p: Product, publication: Publication) {
    const r = commit(upsertOverlay(overlay, [{ ...p, publication }]));
    setMessage(
      r.ok
        ? publication === "archived"
          ? `Archivaste ${p.name}. Ya no aparece en la tienda ni se puede comprar.`
          : `${p.name} volvió a estar publicado.`
        : r.error,
    );
  }

  const usedBrands = taxonomy.brands.filter((b) => all.some((p) => p.brandSlug === b.slug));

  return (
    <div>
      <AdminTitle
        title="Productos"
        description="Todo el catálogo de la demo, incluidos borradores y archivados. Los cambios se ven en la tienda de este navegador."
        actions={
          <Link href="/admin/productos/nuevo" className="inline-flex min-h-11 items-center bg-ink px-5 text-[0.9375rem] font-medium text-paper hover:bg-copper-text">
            Nuevo producto
          </Link>
        }
      />

      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2">
          <label htmlFor="p-q" className="sr-only">
            Buscar
          </label>
          <input
            id="p-q"
            type="search"
            value={q}
            onChange={(e) => resetPage(setQ)(e.target.value)}
            placeholder="Buscar por nombre, modelo o SKU"
            className={INPUT}
          />
        </div>
        <Select id="p-cat" label="Categoría" value={category} onChange={resetPage(setCategory)}>
          <option value="">Todas las categorías</option>
          {taxonomy.categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select id="p-brand" label="Marca" value={brand} onChange={resetPage(setBrand)}>
          <option value="">Todas las marcas</option>
          {usedBrands.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select id="p-stock" label="Stock" value={stock} onChange={resetPage((v: string) => setStock(v as StockLevelFilter))}>
          <option value="all">Todo el stock</option>
          <option value="in">Con stock</option>
          <option value="low">Stock bajo (1 a {LOW_STOCK})</option>
          <option value="out">Sin stock</option>
        </Select>
        <Select id="p-pub" label="Estado" value={pub} onChange={resetPage((v: string) => setPub(v as "" | Publication))}>
          <option value="">Todos los estados</option>
          <option value="published">Publicados</option>
          <option value="draft">Borradores</option>
          <option value="archived">Archivados</option>
        </Select>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
        <p className="text-[0.875rem]" aria-live="polite">
          <span className="font-mono tabular">{rows.length}</span> {rows.length === 1 ? "producto" : "productos"}
        </p>
        <Select id="p-sort" label="Ordenar" value={sort} onChange={(v) => setSort(v as Sort)} inline>
          <option value="nombre">Nombre (A–Z)</option>
          <option value="precio-asc">Menor precio</option>
          <option value="precio-desc">Mayor precio</option>
          <option value="stock-asc">Menos stock</option>
          <option value="recientes">Más recientes</option>
        </Select>
      </div>

      <div role="status" aria-live="polite" className="empty:hidden">
        {message && <p className="mt-4 border-l-2 border-ink py-1 pl-3 text-[0.875rem]">{message}</p>}
      </div>

      {rows.length === 0 ? (
        <div className="border-b border-rule py-12">
          <p>No hay productos con estos filtros.</p>
          <button
            type="button"
            className="mt-3 text-[0.875rem] underline underline-offset-4"
            onClick={() => {
              setQ("");
              setCategory("");
              setBrand("");
              setStock("all");
              setPub("");
            }}
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-[0.875rem]" data-testid="product-table">
              <thead>
                <tr>
                  <th className={`${TH} w-14`}>
                    <span className="sr-only">Imagen</span>
                  </th>
                  <th className={TH}>Producto</th>
                  <th className={TH}>SKU</th>
                  <th className={TH}>Marca</th>
                  <th className={TH}>Categoría</th>
                  <th className={`${TH} text-right`}>Precio</th>
                  <th className={`${TH} text-right`}>Stock</th>
                  <th className={TH}>Estado</th>
                  <th className={TH}>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id} data-product-id={p.id} className="hover:bg-ivory/60">
                    <td className={`${TD} py-1.5`}>
                      {p.images[0] && <ProductImage asset={p.images[0]} sizes="40px" tag={false} decorative className="w-10" />}
                    </td>
                    <td className={TD}>
                      <Link href={`/admin/productos/${p.id}`} className="font-medium hover:text-copper-text">
                        {p.name}
                      </Link>
                    </td>
                    <td className={`${TD} font-mono text-[0.75rem]`}>
                      {p.variants?.length ? `${p.variants.length} variantes` : p.sku}
                    </td>
                    <td className={TD}>{brandName(p.brandSlug)}</td>
                    <td className={TD}>{taxonomy.categories.find((c) => c.slug === p.category)?.shortName}</td>
                    <td className={`${TD} text-right font-mono tabular whitespace-nowrap`}>
                      {p.variants && new Set(p.variants.map((v) => v.price)).size > 1 ? "desde " : ""}
                      {formatARS(p.price)}
                    </td>
                    <td className={`${TD} text-right`}>
                      <StockCell stock={totalStock(p)} />
                    </td>
                    <td className={TD}>
                      <PublicationBadge value={publicationOf(p)} />
                    </td>
                    <td className={`${TD} text-right whitespace-nowrap`}>
                      <RowActions product={p} onPublication={setPublication} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile list */}
          <ul className="divide-y divide-rule lg:hidden" data-testid="product-cards">
            {visible.map((p) => (
              <li key={p.id} className="grid grid-cols-[3.5rem_1fr] gap-3 py-3">
                {p.images[0] && <ProductImage asset={p.images[0]} sizes="56px" tag={false} decorative />}
                <div className="min-w-0">
                  <Link href={`/admin/productos/${p.id}`} className="block font-medium">
                    {p.name}
                  </Link>
                  <p className="mt-0.5 font-mono text-[0.75rem] text-stone">
                    {p.variants?.length ? `${p.variants.length} variantes` : p.sku} · {brandName(p.brandSlug)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem]">
                    <span className="font-mono tabular">{formatARS(p.price)}</span>
                    <StockCell stock={totalStock(p)} />
                    <PublicationBadge value={publicationOf(p)} />
                  </div>
                  <div className="mt-2">
                    <RowActions product={p} onPublication={setPublication} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="Páginas de productos" className="mt-4 flex items-center justify-between text-[0.875rem]">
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
        </>
      )}
    </div>
  );
}

function RowActions({ product, onPublication }: { product: Product; onPublication: (p: Product, v: Publication) => void }) {
  const pub = publicationOf(product);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem]">
      <Link href={`/admin/productos/${product.id}`} className="underline underline-offset-2">
        Editar<span className="sr-only"> {product.name}</span>
      </Link>
      {pub === "published" && (
        <Link href={`/productos/${product.slug}`} className="underline underline-offset-2">
          Ver en tienda<span className="sr-only"> {product.name}</span>
        </Link>
      )}
      {pub === "archived" ? (
        <button type="button" onClick={() => onPublication(product, "published")} className="underline underline-offset-2">
          Restaurar<span className="sr-only"> {product.name}</span>
        </button>
      ) : (
        <button type="button" onClick={() => onPublication(product, "archived")} className="text-copper-text underline underline-offset-2">
          Archivar<span className="sr-only"> {product.name}</span>
        </button>
      )}
    </span>
  );
}

function Select({
  id,
  label,
  value,
  onChange,
  children,
  inline,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "flex items-center gap-2" : ""}>
      <label htmlFor={id} className={inline ? "text-[0.8125rem] text-stone" : "sr-only"}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inline ? `${SELECT} w-auto` : SELECT}>
        {children}
      </select>
    </div>
  );
}
