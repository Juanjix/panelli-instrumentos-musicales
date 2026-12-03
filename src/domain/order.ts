/**
 * Demo order domain: quoting a cart and building the minimal, versioned
 * order snapshot. Pure and framework-free. A demo order never represents a
 * real payment: its status is always "demo" and payment is "sin cobro".
 */
import {
  deliveryMethods,
  paymentMethods,
  demoCustomer,
  type DeliveryMethodId,
  type PaymentMethodId,
} from "../config/commerce.ts";
import { resolveCart, type CartLine, type SkuIndex } from "./cart.ts";
import type { ARS } from "./types.ts";

export const ORDER_SCHEMA_VERSION = 1;

export interface DemoOrderLine {
  sku: string;
  productId: string;
  variantId?: string;
  /** Brand + model at the time of the order. */
  name: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: ARS;
  subtotal: ARS;
}

export interface DemoOrder {
  schemaVersion: typeof ORDER_SCHEMA_VERSION;
  id: string;
  /** One per checkout attempt; lets order creation be idempotent. */
  checkoutKey: string;
  createdAt: string;
  status: "demo";
  payment: {
    method: PaymentMethodId;
    label: string;
    status: "simulado-sin-cobro";
  };
  delivery: { method: DeliveryMethodId; label: string };
  customer: { name: string; fictional: true };
  lines: DemoOrderLine[];
  units: number;
  subtotal: ARS;
  shippingCost: ARS;
  total: ARS;
}

export interface Quote {
  lines: DemoOrderLine[];
  units: number;
  subtotal: ARS;
  shippingCost: ARS;
  total: ARS;
  delivery: (typeof deliveryMethods)[number];
}

export type QuoteResult = { ok: true; quote: Quote } | { ok: false; reason: "empty" | "issues" | "unknown-delivery" };

/** Revalidates the cart against the catalogue and prices it. */
export function quoteCart(lines: readonly CartLine[], index: SkuIndex, deliveryId: DeliveryMethodId): QuoteResult {
  const delivery = deliveryMethods.find((d) => d.id === deliveryId);
  if (!delivery) return { ok: false, reason: "unknown-delivery" };
  if (lines.length === 0) return { ok: false, reason: "empty" };
  const cart = resolveCart(lines, index);
  if (!cart.ready) return { ok: false, reason: cart.issues > 0 ? "issues" : "empty" };
  const orderLines = cart.lines.map(({ line, item, unitPrice, subtotal }) => {
    const l: DemoOrderLine = {
      sku: line.sku,
      productId: line.productId,
      name: `${item!.brandName} ${item!.model}`.trim(),
      quantity: line.quantity,
      unitPrice,
      subtotal,
    };
    if (line.variantId) l.variantId = line.variantId;
    if (item!.variantLabel) l.variantLabel = item!.variantLabel;
    return l;
  });
  return {
    ok: true,
    quote: {
      lines: orderLines,
      units: cart.units,
      subtotal: cart.subtotal,
      shippingCost: delivery.cost,
      total: cart.subtotal + delivery.cost,
      delivery,
    },
  };
}

/** "DEMO-261203-7KQ4": date plus a short random suffix. */
export function newOrderId(now: Date, random: () => number = Math.random): string {
  const d = now.toISOString().slice(2, 10).replaceAll("-", "");
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += alphabet[Math.floor(random() * alphabet.length)];
  return `DEMO-${d}-${suffix}`;
}

export function buildDemoOrder(
  quote: Quote,
  paymentId: PaymentMethodId,
  meta: { id: string; checkoutKey: string; createdAt: string },
): DemoOrder {
  const payment = paymentMethods.find((p) => p.id === paymentId) ?? paymentMethods[0]!;
  return {
    schemaVersion: ORDER_SCHEMA_VERSION,
    id: meta.id,
    checkoutKey: meta.checkoutKey,
    createdAt: meta.createdAt,
    status: "demo",
    payment: {
      method: payment.id,
      label: payment.label,
      status: "simulado-sin-cobro",
    },
    delivery: { method: quote.delivery.id, label: quote.delivery.label },
    customer: { name: demoCustomer.name, fictional: true },
    lines: quote.lines,
    units: quote.units,
    subtotal: quote.subtotal,
    shippingCost: quote.shippingCost,
    total: quote.total,
  };
}

const isInt = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;

/** Structural check for orders read back from storage. */
export function isDemoOrder(x: unknown): x is DemoOrder {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    o.schemaVersion === ORDER_SCHEMA_VERSION &&
    typeof o.id === "string" &&
    typeof o.checkoutKey === "string" &&
    typeof o.createdAt === "string" &&
    o.status === "demo" &&
    Array.isArray(o.lines) &&
    o.lines.every(
      (l: unknown) =>
        !!l &&
        typeof (l as DemoOrderLine).sku === "string" &&
        typeof (l as DemoOrderLine).name === "string" &&
        isInt((l as DemoOrderLine).quantity) &&
        isInt((l as DemoOrderLine).unitPrice),
    ) &&
    isInt(o.subtotal) &&
    isInt(o.shippingCost) &&
    isInt(o.total) &&
    !!o.payment &&
    !!o.delivery
  );
}
