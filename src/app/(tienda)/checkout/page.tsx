import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CheckoutView } from "@/components/commerce/checkout-view";

export const metadata: Metadata = { title: "Checkout de demostración" };

export default function CheckoutPage() {
  return (
    <div className="container-taller pb-16">
      <PageHeader
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito", href: "/carrito" }, { label: "Checkout" }]}
        title="Checkout"
        description="Compra simulada: no se piden datos personales ni de pago, y no se cobra nada."
      />
      <CheckoutView />
    </div>
  );
}
