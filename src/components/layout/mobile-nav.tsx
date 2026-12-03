"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Menu, X } from "lucide-react";
import type { NavCategory } from "@/lib/navigation";
import { pad2 } from "@/lib/format";

/**
 * Hierarchical mobile navigation in a native <dialog> (focus trap, inert
 * background and Escape handling come from the platform).
 */
export function MobileNav({ categories }: { categories: NavCategory[] }) {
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
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-[26rem] bg-paper p-0 text-ink"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between border-b border-ink px-4">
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
              <p className="font-serif text-[1.375rem] tracking-[0.14em]">Menú</p>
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
                    <li key={c.slug} className="border-b border-rule">
                      <button
                        type="button"
                        ref={(el) => {
                          if (!level && i === 0) focusTarget.current = el;
                        }}
                        onClick={() => setLevel(c.slug)}
                        className="flex min-h-14 w-full items-center gap-3 text-left"
                      >
                        <span className="w-6 font-mono text-[0.6875rem] text-stone">{pad2(i + 1)}</span>
                        <span className="flex-1 font-serif text-[1.375rem] leading-tight">{c.name}</span>
                        <ChevronRight aria-hidden className="size-4 text-stone" strokeWidth={1.6} />
                      </button>
                    </li>
                  ))}
                </ul>
                <ul className="mt-6 space-y-1 text-[0.9375rem]">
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
                  className="mt-6 font-serif text-[2rem] leading-none tracking-[-0.02em] outline-none"
                >
                  {current.name}
                </h2>
                <Link
                  href={current.href}
                  onClick={close}
                  className="mt-4 flex min-h-11 items-center border-b border-ink text-[0.9375rem] font-medium"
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
      <h3 className="label text-stone">{title}</h3>
      <ul className="mt-1">
        {links.map((l) => (
          <li key={l.href} className="border-b border-rule">
            <Link href={l.href} onClick={onNavigate} className="flex min-h-12 items-center justify-between text-[0.9375rem]">
              {l.label}
              {l.count !== undefined && <span className="font-mono text-[0.6875rem] text-stone">{l.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
