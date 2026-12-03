import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductEditorRoute } from "@/components/admin/route-params";
import { Loading } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Editar producto" };

/** Products live in the browser-local demo catalogue, so the editor resolves the id on the client. */
export default function EditProduct({ params }: PageProps<"/admin/productos/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <ProductEditorRoute params={params} />
    </Suspense>
  );
}
