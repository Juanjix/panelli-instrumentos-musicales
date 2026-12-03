"use client";

import { use } from "react";
import { ProductEditor } from "./product-editor";
import { OrderDetail } from "./orders";

export function ProductEditorRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ProductEditor productId={decodeURIComponent(id)} />;
}

export function OrderDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <OrderDetail orderId={decodeURIComponent(id)} />;
}
