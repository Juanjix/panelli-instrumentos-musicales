import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetailRoute } from "@/components/admin/route-params";
import { Loading } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Pedido" };

export default function AdminOrder({ params }: PageProps<"/admin/pedidos/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <OrderDetailRoute params={params} />
    </Suspense>
  );
}
