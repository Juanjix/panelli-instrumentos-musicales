import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/layout/page-header";
import { OrderConfirmation } from "@/components/commerce/order-confirmation";

export const metadata: Metadata = {
  title: "Pedido de demostración",
  robots: { index: false },
};

export default function ConfirmationPage() {
  return (
    <div className="container-taller pb-16">
      <div className="pt-6 pb-6 sm:pt-8">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Pedido de demostración" }]} />
      </div>
      <Suspense
        fallback={
          <div className="border-t border-ink py-10">
            <p className="text-stone">Buscando el pedido…</p>
          </div>
        }
      >
        <OrderConfirmation />
      </Suspense>
    </div>
  );
}
