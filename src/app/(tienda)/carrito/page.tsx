import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CartView } from "@/components/commerce/cart-view";

export const metadata: Metadata = { title: "Carrito" };

export default function CartPage() {
  return (
    <div className="container-taller pb-16">
      <PageHeader crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]} title="Carrito" />
      <CartView />
    </div>
  );
}
