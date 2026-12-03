"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { NavCategory } from "@/lib/navigation";
import { InstrumentArt } from "@/components/media/instrument-art";
import { pad2 } from "@/lib/format";

/**
 * Desktop mega menu. Click or hover opens a full-width panel; Escape and
 * outside clicks close it and return focus to the trigger.
 */
export function MegaMenu({ categories }: { categories: NavCategory[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const pathname = usePathname();
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = useCallback((returnFocus = false) => {
    setOpen((current) => {
      if (returnFocus && current) triggers.current.get(current)?.focus();
      return null;
    });
  }, []);

  // Close when the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, close]);

  const schedule = (fn: () => void, ms: number) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(fn, ms);
  };

  return (
    <div
      ref={rootRef}
      className="relative hidden lg:block"
      onPointerLeave={(e) => e.pointerType === "mouse" && schedule(() => setOpen(null), 180)}
    >
      <nav aria-label="Categorías" className="container-taller">
        <ul className="flex items-stretch gap-x-3.5 xl:gap-x-8">
          {categories.map((c) => {
            const isOpen = open === c.slug;
            const panelId = `${baseId}-${c.slug}`;
            const active = pathname.startsWith(c.href);
            return (
              <li key={c.slug} className="flex">
                <button
                  ref={(el) => {
                    if (el) triggers.current.set(c.slug, el);
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={(e) => {
                    setOpen(isOpen ? null : c.slug);
                    // Keyboard activation: move focus into the panel.
                    if (!isOpen && e.detail === 0) {
                      requestAnimationFrame(() =>
                        document.getElementById(panelId)?.querySelector<HTMLAnchorElement>("a")?.focus(),
                      );
                    }
                  }}
                  onPointerEnter={(e) =>
                    e.pointerType === "mouse" && schedule(() => setOpen(c.slug), open ? 0 : 140)
                  }
                  className={`group -mb-px flex min-h-11 items-center gap-1 border-b-2 py-3 text-[0.875rem] whitespace-nowrap transition-colors ${
                    isOpen || active ? "border-copper" : "border-transparent hover:border-rule"
                  }`}
                >
                  {c.name}
                  <ChevronDown
                    aria-hidden
                    strokeWidth={1.6}
                    className={`size-3.5 text-stone transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
              </li>
            );
          })}
          <li className="ml-auto flex pl-2">
            <Link
              href="/productos"
              className="-mb-px flex min-h-11 items-center border-b-2 border-transparent py-3 text-[0.875rem] whitespace-nowrap hover:border-rule"
            >
              <span className="xl:hidden">Catálogo</span>
              <span className="hidden xl:inline">Todo el catálogo</span>
            </Link>
          </li>
        </ul>
      </nav>

      {categories.map((c) => (
        <div
          key={c.slug}
          id={`${baseId}-${c.slug}`}
          hidden={open !== c.slug}
          onPointerEnter={(e) => e.pointerType === "mouse" && hoverTimer.current && clearTimeout(hoverTimer.current)}
          className="absolute inset-x-0 top-full z-40 border-y border-ink bg-paper"
        >
          <div className="container-taller grid grid-cols-12 gap-8 py-9">
            <div className="col-span-3">
              <p className="label text-stone">{pad2(categories.indexOf(c) + 1)} — Categoría</p>
              <p className="mt-3 font-serif text-[2.25rem] leading-none tracking-[-0.02em]">{c.name}</p>
              <Link
                href={c.href}
                onClick={() => setOpen(null)}
                className="mt-6 inline-flex items-center gap-2 border-b border-copper pb-0.5 text-[0.875rem]"
              >
                Ver {c.count} productos <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
              </Link>
            </div>
            <MenuColumn title="Tipo" links={c.subcategories} onNavigate={() => setOpen(null)} />
            <MenuColumn title="Marcas" links={c.brands} onNavigate={() => setOpen(null)} />
            <MenuColumn
              title="Colecciones"
              links={[...c.collections, { label: "Recién llegados", href: "/colecciones/recien-llegados" }].filter(
                (l, i, arr) => arr.findIndex((x) => x.href === l.href) === i,
              )}
              onNavigate={() => setOpen(null)}
            />
            {c.featured && (
              <Link
                href={c.featured.href}
                onClick={() => setOpen(null)}
                className="group col-span-3 grid grid-cols-[7rem_1fr] gap-4 border-l border-rule pl-8"
              >
                <span className="relative block aspect-[4/5] bg-ivory">
                  {c.featured.image.kind === "illustration" && (
                    <InstrumentArt
                      art={c.featured.image.art}
                      view="full"
                      palette={c.featured.image.palette}
                      id={`menu-${c.featured.image.id}`}
                      label=""
                      decorative
                      className="absolute inset-0 h-full w-full p-2"
                    />
                  )}
                </span>
                <span className="flex flex-col">
                  <span className="label text-stone">Destacado · {c.featured.brand}</span>
                  <span className="mt-2 font-serif text-[1.25rem] leading-tight group-hover:text-copper-text">
                    {c.featured.title}
                  </span>
                  <span className="mt-auto font-mono text-[0.875rem] tabular">{c.featured.price}</span>
                </span>
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function MenuColumn({
  title,
  links,
  onNavigate,
}: {
  title: string;
  links: { label: string; href: string; count?: number }[];
  onNavigate: () => void;
}) {
  if (!links.length) return <div className="col-span-2" />;
  return (
    <div className="col-span-2">
      <p className="label border-b border-ink pb-2 text-stone">{title}</p>
      <ul className="mt-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              onClick={onNavigate}
              className="flex min-h-9 items-center justify-between gap-3 text-[0.9375rem] hover:text-copper-text"
            >
              <span>{l.label}</span>
              {l.count !== undefined && (
                <span className="font-mono text-[0.6875rem] text-stone tabular">{l.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
