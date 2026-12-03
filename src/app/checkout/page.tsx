import type { Metadata } from "next";
import { getCatalog } from "@/repositories";
import { PageHeader } from "@/components/layout/page-header";
import { CheckoutView } from "@/components/commerce/checkout-view";

export const metadata: Metadata = { title: "Checkout de demostración" };

export default async function CheckoutPage() {
  const index = await getCatalog().getSkuIndex();
  return (
    <div className="container-taller pb-16">
      <PageHeader
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito", href: "/carrito" }, { label: "Checkout" }]}
        title="Checkout"
        description="Compra simulada: no se piden datos personales ni de pago, y no se cobra nada."
      />
      <CheckoutView index={index} />
    </div>
  );
}
