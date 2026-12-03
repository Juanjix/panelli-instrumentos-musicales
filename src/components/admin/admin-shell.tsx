"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { site } from "@/config/site";
import { ResetDemo } from "./reset-demo";

const NAV = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/inventario", label: "Inventario" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/importar", label: "Importar" },
];

function AdminNav() {
  return <AdminNavLinks path={usePathname()} />;
}

function AdminNavLinks({ path }: { path: string }) {
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <ul className="no-scrollbar mx-auto flex max-w-[96rem] gap-6 overflow-x-auto px-4 text-[0.875rem] sm:px-8">
      {NAV.map((n) => (
        <li key={n.href}>
          <Link
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className={`flex min-h-11 items-center border-b-2 whitespace-nowrap ${
              active(n.href) ? "border-copper text-paper" : "border-transparent text-paper/70 hover:text-paper"
            }`}
          >
            {n.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper">
      <a
        href="#admin-contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
      >
        Saltar al contenido
      </a>
      <p className="bg-copper-text px-4 py-1.5 text-center text-[0.75rem] text-paper sm:px-8" data-testid="admin-demo-notice">
        Administración de demostración, de acceso público y sin usuarios: no es un panel seguro. Los cambios se guardan
        solo en este navegador.
      </p>
      <header className="bg-ink text-paper">
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-8">
          <Link href="/admin" className="flex items-baseline gap-3">
            <span className="font-serif text-[1.375rem] tracking-[0.16em]">{site.wordmark}</span>
            <span className="label text-paper/70">Administración</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <ResetDemo />
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-1.5 bg-paper px-3 text-[0.8125rem] font-medium text-ink hover:bg-ivory"
            >
              Ver tienda
              <ArrowUpRight aria-hidden className="size-4" strokeWidth={1.6} />
            </Link>
          </div>
        </div>
        <nav aria-label="Administración" className="border-t border-paper/15">
          {/* The active marker depends on the URL; the static fallback keeps the links usable while it streams. */}
          <Suspense fallback={<AdminNavLinks path="" />}>
            <AdminNav />
          </Suspense>
        </nav>
      </header>
      <main id="admin-contenido" className="mx-auto max-w-[96rem] px-4 pt-6 pb-20 sm:px-8 sm:pt-8">
        {children}
      </main>
    </div>
  );
}
