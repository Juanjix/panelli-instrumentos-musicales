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

const isMoney = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
const isQty = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n > 0;
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const ORDER_ID = /^DEMO-\d{6}-[A-Z0-9]{4,12}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function isOrderLine(x: unknown): x is DemoOrderLine {
  if (!x || typeof x !== "object") return false;
  const l = x as Record<string, unknown>;
  return (
    nonEmpty(l.sku) &&
    nonEmpty(l.productId) &&
    (l.variantId === undefined || nonEmpty(l.variantId)) &&
    nonEmpty(l.name) &&
    (l.variantLabel === undefined || nonEmpty(l.variantLabel)) &&
    isQty(l.quantity) &&
    isMoney(l.unitPrice) &&
    isMoney(l.subtotal) &&
    l.subtotal === l.unitPrice * l.quantity
  );
}

/**
 * Strict structural check for orders read back from storage: identifiers,
 * timestamps, enums, positive quantities, whole-peso amounts and internally
 * consistent totals. Anything else is ignored by the repository.
 */
export function isDemoOrder(x: unknown): x is DemoOrder {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (o.schemaVersion !== ORDER_SCHEMA_VERSION || o.status !== "demo") return false;
  if (!nonEmpty(o.id) || !ORDER_ID.test(o.id) || !nonEmpty(o.checkoutKey)) return false;
  if (!nonEmpty(o.createdAt) || !ISO_DATE.test(o.createdAt) || Number.isNaN(Date.parse(o.createdAt))) return false;
  const pay = o.payment as Record<string, unknown> | null | undefined;
  if (!pay || !paymentMethods.some((p) => p.id === pay.method) || pay.status !== "simulado-sin-cobro" || !nonEmpty(pay.label))
    return false;
  const del = o.delivery as Record<string, unknown> | null | undefined;
  if (!del || !deliveryMethods.some((d) => d.id === del.method) || !nonEmpty(del.label)) return false;
  const cust = o.customer as Record<string, unknown> | null | undefined;
  if (!cust || cust.fictional !== true || !nonEmpty(cust.name)) return false;
  if (!Array.isArray(o.lines) || o.lines.length === 0 || !o.lines.every(isOrderLine)) return false;
  const lines = o.lines as DemoOrderLine[];
  if (!isQty(o.units) || !isMoney(o.subtotal) || !isMoney(o.shippingCost) || !isMoney(o.total)) return false;
  return (
    o.units === lines.reduce((s, l) => s + l.quantity, 0) &&
    o.subtotal === lines.reduce((s, l) => s + l.subtotal, 0) &&
    o.total === o.subtotal + o.shippingCost
  );
}
