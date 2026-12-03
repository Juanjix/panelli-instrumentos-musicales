"use client";

import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { CatalogQuery, CatalogResult, SortKey } from "@/domain/types";
import { SORT_OPTIONS, toSearchParams } from "@/lib/catalog";

interface PanelProps {
  basePath: string;
  query: CatalogQuery;
  facets: CatalogResult["facets"];
  /** Category is fixed by the route (/categorias/...). */
  fixedCategory: boolean;
  idPrefix: string;
}

/** Pushes the new query to the URL; controls reflect it optimistically. */
function useCatalogNavigation(basePath: string, fixedCategory: boolean, query: CatalogQuery) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(query);
  const go = (q: CatalogQuery) => {
    // Any filter or sort change goes back to the first page.
    const params = toSearchParams({ ...q, page: undefined }, fixedCategory).toString();
    startTransition(() => {
      setOptimistic(q);
      router.push(params ? `${basePath}?${params}` : basePath, { scroll: false });
    });
  };
  return { go, pending, query: optimistic };
}

export function FilterPanel({ basePath, query: serverQuery, facets, fixedCategory, idPrefix }: PanelProps) {
  const { go, pending, query } = useCatalogNavigation(basePath, fixedCategory, serverQuery);
  const [min, setMin] = useState(query.minPrice ? String(query.minPrice) : "");
  const [max, setMax] = useState(query.maxPrice ? String(query.maxPrice) : "");

  const [syncedQuery, setSyncedQuery] = useState(serverQuery);
  if (syncedQuery !== serverQuery) {
    setSyncedQuery(serverQuery);
    setMin(serverQuery.minPrice ? String(serverQuery.minPrice) : "");
    setMax(serverQuery.maxPrice ? String(serverQuery.maxPrice) : "");
  }

  const toggleBrand = (slug: string) => {
    const set = new Set(query.brands ?? []);
    if (set.has(slug)) set.delete(slug);
    else set.add(slug);
    go({ ...query, brands: [...set] });
  };

  return (
    <div aria-busy={pending} className={pending ? "opacity-60 transition-opacity" : "transition-opacity"}>
      {!fixedCategory && facets.categories.length > 0 && (
        <fieldset className="border-t border-ink pt-3 pb-6">
          <legend className="float-left mb-2 w-full text-[0.9375rem] font-semibold">Categoría</legend>
          <div className="clear-both">
            <Radio
              id={`${idPrefix}-cat-all`}
              name={`${idPrefix}-cat`}
              checked={!query.category}
              onChange={() => go({ ...query, category: undefined, subcategory: undefined })}
              label="Todas"
            />
            {facets.categories.map((c) => (
              <Radio
                key={c.value}
                id={`${idPrefix}-cat-${c.value}`}
                name={`${idPrefix}-cat`}
                checked={query.category === c.value}
                onChange={() => go({ ...query, category: c.value as CatalogQuery["category"], subcategory: undefined })}
                label={c.label}
                count={c.count}
              />
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="border-t border-ink pt-3 pb-6">
        <legend className="float-left mb-2 w-full text-[0.9375rem] font-semibold">Marca</legend>
        <div className="clear-both">
          {facets.brands.map((b) => (
            <Check
              key={b.value}
              id={`${idPrefix}-brand-${b.value}`}
              checked={query.brands?.includes(b.value) ?? false}
              onChange={() => toggleBrand(b.value)}
              label={b.label}
              count={b.count}
            />
          ))}
          {/* Keep selected brands visible even when other filters leave them with 0 results. */}
          {(query.brands ?? [])
            .filter((slug) => !facets.brands.some((b) => b.value === slug))
            .map((slug) => (
              <Check key={slug} id={`${idPrefix}-brand-${slug}`} checked onChange={() => toggleBrand(slug)} label={slug} count={0} />
            ))}
        </div>
      </fieldset>

      <fieldset className="border-t border-ink pt-3 pb-6">
        <legend className="float-left mb-3 w-full text-[0.9375rem] font-semibold">Precio (ARS)</legend>
        <form
          className="clear-both"
          onSubmit={(e) => {
            e.preventDefault();
            const lo = Number(min.replace(/\D/g, "")) || undefined;
            const hi = Number(max.replace(/\D/g, "")) || undefined;
            go({ ...query, minPrice: lo, maxPrice: hi && lo && hi < lo ? lo : hi });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <PriceInput id={`${idPrefix}-min`} label="Desde" value={min} onChange={setMin} placeholder={String(facets.priceRange.min)} />
            <PriceInput id={`${idPrefix}-max`} label="Hasta" value={max} onChange={setMax} placeholder={String(facets.priceRange.max)} />
          </div>
          <button type="submit" className="mt-3 min-h-10 w-full rounded-full border border-ink text-[0.875rem] font-semibold hover:bg-ink hover:text-surface">
            Aplicar precio
          </button>
        </form>
      </fieldset>

      <fieldset className="border-t border-ink pt-3 pb-2">
        <legend className="float-left mb-2 w-full text-[0.9375rem] font-semibold">Disponibilidad</legend>
        <div className="clear-both">
          <Check
            id={`${idPrefix}-stock`}
            checked={query.inStockOnly ?? false}
            onChange={() => go({ ...query, inStockOnly: !query.inStockOnly })}
            label="Solo con stock"
            count={facets.inStock}
          />
        </div>
      </fieldset>
    </div>
  );
}

export function SortSelect({
  basePath,
  query,
  fixedCategory,
  id,
}: {
  basePath: string;
  query: CatalogQuery;
  fixedCategory: boolean;
  id: string;
}) {
  const { go, query: current } = useCatalogNavigation(basePath, fixedCategory, query);
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-[0.8125rem] text-muted">
        Ordenar
      </label>
      <select
        id={id}
        value={current.sort ?? "relevancia"}
        onChange={(e) => go({ ...current, sort: e.target.value as SortKey })}
        className="min-h-10 border border-ink bg-surface py-1 pr-8 pl-3 text-[0.875rem]"
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function FilterDrawer(props: Omit<PanelProps, "idPrefix"> & { total: number; activeCount: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Close the drawer if the viewport grows to desktop.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 64rem)");
    const onChange = () => mq.matches && ref.current?.close();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-haspopup="dialog"
        className="flex min-h-11 items-center gap-2 border border-ink px-4 text-[0.875rem] font-medium lg:hidden"
      >
        <SlidersHorizontal aria-hidden className="size-4" strokeWidth={1.6} />
        Filtrar{props.activeCount ? ` (${props.activeCount})` : ""}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="filtros-titulo"
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[24rem] bg-surface p-0 text-ink"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between border-b border-ink px-5">
            <h2 id="filtros-titulo" className="font-display font-semibold text-[1.5rem]">
              Filtros
            </h2>
            <button type="button" onClick={() => ref.current?.close()} className="-mr-2 grid size-11 place-items-center" aria-label="Cerrar filtros">
              <X aria-hidden className="size-5" strokeWidth={1.6} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <div className="mb-6">
              <SortSelect basePath={props.basePath} query={props.query} fixedCategory={props.fixedCategory} id="orden-movil" />
            </div>
            <FilterPanel {...props} idPrefix="m" />
          </div>
          <div className="border-t border-ink p-4">
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="min-h-12 w-full rounded-full bg-brand text-[1rem] font-semibold text-surface hover:bg-brand-deep"
            >
              Ver {props.total} {props.total === 1 ? "producto" : "productos"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */

function Check({
  id,
  checked,
  onChange,
  label,
  count,
}: {
  id: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  count?: number;
}) {
  return (
    <div className="flex min-h-10 items-center gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="peer size-4 shrink-0 appearance-none border border-ink bg-surface checked:bg-ink checked:shadow-[inset_0_0_0_3px_var(--color-surface)]"
      />
      <label htmlFor={id} className="flex flex-1 cursor-pointer items-baseline justify-between gap-3 text-[0.9375rem]">
        {label}
        {count !== undefined && <span className="tabular text-[0.6875rem] text-muted">{count}</span>}
      </label>
    </div>
  );
}

function Radio({
  id,
  name,
  checked,
  onChange,
  label,
  count,
}: {
  id: string;
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  count?: number;
}) {
  return (
    <div className="flex min-h-10 items-center gap-3">
      <input
        id={id}
        name={name}
        type="radio"
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 appearance-none rounded-full border border-ink bg-surface checked:bg-ink checked:shadow-[inset_0_0_0_3px_var(--color-surface)]"
      />
      <label htmlFor={id} className="flex flex-1 cursor-pointer items-baseline justify-between gap-3 text-[0.9375rem]">
        {label}
        {count !== undefined && <span className="tabular text-[0.6875rem] text-muted">{count}</span>}
      </label>
    </div>
  );
}

function PriceInput({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-[0.75rem] text-muted">
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        placeholder={Number(placeholder).toLocaleString("es-AR")}
        className="mt-1 min-h-10 w-full border-b border-ink bg-transparent tabular text-[0.875rem] placeholder:text-muted/70 focus:outline-none focus-visible:border-brand"
      />
    </div>
  );
}
