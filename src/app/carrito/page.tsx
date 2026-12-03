import type { Metadata } from "next";
import { getCatalog } from "@/repositories";
import { PageHeader } from "@/components/layout/page-header";
import { CartView } from "@/components/commerce/cart-view";

export const metadata: Metadata = { title: "Carrito" };

export default async function CartPage() {
  // Current prices and stock come from the catalogue, not from the stored cart.
  const index = await getCatalog().getSkuIndex();
  return (
    <div className="container-taller pb-16">
      <PageHeader crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]} title="Carrito" />
      <CartView index={index} />
    </div>
  );
}
