import type { Metadata } from "next";
import { Suspense } from "react";
import { Inventory } from "@/components/admin/inventory";
import { Loading } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Inventario" };

export default function AdminInventory() {
  return (
    <Suspense fallback={<Loading />}>
      <Inventory />
    </Suspense>
  );
}
