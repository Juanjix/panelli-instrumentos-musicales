"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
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
              active(n.href) ? "border-red text-surface" : "border-transparent text-surface/70 hover:text-surface"
            }`}
          >
            {n.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function AdminShell({ children, brand }: { children: React.ReactNode; brand?: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface">
      <a
        href="#admin-contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-surface"
      >
        Saltar al contenido
      </a>
      <p className="bg-brand px-4 py-1.5 text-center text-[0.75rem] text-surface sm:px-8" data-testid="admin-demo-notice">
        Administración de demostración, de acceso público y sin usuarios: no es un panel seguro. Los cambios se guardan
        solo en este navegador.
      </p>
      <header className="bg-ink text-surface">
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-8">
          <Link href="/admin" className="flex items-center gap-3" aria-label="PANELLI, administración">
            {brand}
            <span className="border-l border-surface/25 pl-3 text-[0.875rem] font-medium text-surface/80">Administración</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <ResetDemo />
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-1.5 bg-surface px-3 text-[0.875rem] font-medium text-ink hover:bg-tile"
            >
              Ver tienda
              <ArrowUpRight aria-hidden className="size-4" strokeWidth={1.6} />
            </Link>
          </div>
        </div>
        <nav aria-label="Administración" className="border-t border-surface/15">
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
