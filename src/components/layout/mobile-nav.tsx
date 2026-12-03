"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Menu, X } from "lucide-react";
import type { NavCategory } from "@/lib/navigation";

/**
 * Hierarchical mobile navigation in a native <dialog> (focus trap, inert
 * background and Escape handling come from the platform).
 */
export function MobileNav({ categories, brand }: { categories: NavCategory[]; brand?: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [level, setLevel] = useState<string | null>(null);
  const focusTarget = useRef<HTMLElement | null>(null);
  const pathname = usePathname();

  const close = () => dialogRef.current?.close();

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setLevel(null);
  }
  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  useEffect(() => {
    focusTarget.current?.focus();
  }, [level]);

  const current = categories.find((c) => c.slug === level);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setLevel(null);
          dialogRef.current?.showModal();
        }}
        className="-ml-2 grid size-11 place-items-center lg:hidden"
        aria-label="Abrir menú"
        aria-haspopup="dialog"
      >
        <Menu aria-hidden className="size-5" strokeWidth={1.6} />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menú"
        onClose={() => setLevel(null)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-[26rem] bg-surface-raised p-0 text-ink"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between border-b border-line px-4">
            {current ? (
              <button
                type="button"
                ref={(el) => {
                  if (current) focusTarget.current = el;
                }}
                onClick={() => setLevel(null)}
                className="-ml-2 flex min-h-11 items-center gap-2 px-2 text-[0.9375rem]"
              >
                <ArrowLeft aria-hidden className="size-4" strokeWidth={1.6} /> Volver
              </button>
            ) : (
              <p className="flex items-center gap-2.5 font-display text-[1.125rem] font-semibold">
                {brand}
                <span>Menú</span>
              </p>
            )}
            <button
              type="button"
              onClick={close}
              className="-mr-2 grid size-11 place-items-center"
              aria-label="Cerrar menú"
            >
              <X aria-hidden className="size-5" strokeWidth={1.6} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-10">
            {!current ? (
              <>
                <ul className="mt-2">
                  {categories.map((c, i) => (
                    <li key={c.slug} className="border-b border-line">
                      <button
                        type="button"
                        ref={(el) => {
                          if (!level && i === 0) focusTarget.current = el;
                        }}
                        onClick={() => setLevel(c.slug)}
                        className="flex min-h-14 w-full items-center gap-3 text-left"
                      >
                        <span className="flex-1 font-display text-[1.375rem] leading-tight font-semibold tracking-[-0.02em]">{c.name}</span>
                        <span className="text-[0.8125rem] text-muted tabular">{c.count}</span>
                        <ChevronRight aria-hidden className="size-4 text-muted" strokeWidth={1.6} />
                      </button>
                    </li>
                  ))}
                </ul>
                <ul className="mt-6 space-y-1 text-[1rem] font-medium">
                  <li>
                    <Link href="/productos" onClick={close} className="flex min-h-11 items-center">
                      Todo el catálogo
                    </Link>
                  </li>
                  <li>
                    <Link href="/colecciones/recien-llegados" onClick={close} className="flex min-h-11 items-center">
                      Recién llegados
                    </Link>
                  </li>
                  <li>
                    <Link href="/local" onClick={close} className="flex min-h-11 items-center">
                      El local
                    </Link>
                  </li>
                </ul>
              </>
            ) : (
              <div>
                <h2
                  tabIndex={-1}
                  className="mt-6 font-display text-[2rem] leading-none font-semibold tracking-[-0.03em] outline-none"
                >
                  {current.name}
                </h2>
                <Link
                  href={current.href}
                  onClick={close}
                  className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-brand px-5 text-[0.9375rem] font-semibold text-surface"
                >
                  Ver los {current.count} productos
                </Link>
                <MobileGroup title="Tipo" links={current.subcategories} onNavigate={close} />
                <MobileGroup title="Marcas" links={current.brands} onNavigate={close} />
                <MobileGroup title="Colecciones" links={current.collections} onNavigate={close} />
              </div>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

function MobileGroup({
  title,
  links,
  onNavigate,
}: {
  title: string;
  links: { label: string; href: string; count?: number }[];
  onNavigate: () => void;
}) {
  if (!links.length) return null;
  return (
    <section className="mt-7">
      <h3 className="label text-muted">{title}</h3>
      <ul className="mt-1">
        {links.map((l) => (
          <li key={l.href} className="border-b border-line">
            <Link href={l.href} onClick={onNavigate} className="flex min-h-12 items-center justify-between text-[0.9375rem]">
              {l.label}
              {l.count !== undefined && <span className="text-[0.8125rem] text-muted tabular">{l.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
