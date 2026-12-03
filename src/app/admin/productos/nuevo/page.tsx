import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductEditor } from "@/components/admin/product-editor";
import { Loading } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NewProduct() {
  return (
    <Suspense fallback={<Loading />}>
      <ProductEditor />
    </Suspense>
  );
}
