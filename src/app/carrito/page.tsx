import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Carrito" };

export default function CartPage() {
  return (
    <div className="container-taller">
      <PageHeader crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]} title="Carrito" />
      <div className="max-w-2xl border-t border-ink py-10">
        <p className="font-serif text-h2">El carrito se habilita en la próxima etapa de la demo.</p>
        <p className="mt-4 text-stone">
          En esta etapa podés recorrer el catálogo, buscar, filtrar y ver las fichas de producto. El carrito y el checkout
          simulado llegan en la siguiente entrega.
        </p>
        <Link href="/productos" className="mt-8 inline-flex min-h-12 items-center bg-ink px-6 text-[0.9375rem] font-medium text-paper">
          Seguir viendo el catálogo
        </Link>
      </div>
    </div>
  );
}
