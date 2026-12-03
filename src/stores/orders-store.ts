"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createLocalOrderRepository, ORDERS_STORAGE_KEY, type OrderRepository } from "@/repositories/orders";
import type { DemoOrder } from "@/domain/order";

/**
 * Read model over the demo orders in localStorage, through the same
 * `OrderRepository` the checkout writes with. Re-renders on changes in
 * this tab (notifyOrdersChanged) and in other tabs (storage event).
 */
const listeners = new Set<() => void>();

export function notifyOrdersChanged() {
  for (const l of listeners) l();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => (e.key === ORDERS_STORAGE_KEY || e.key === null) && onChange();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function snapshot(): string {
  try {
    return window.localStorage.getItem(ORDERS_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Repository over a fixed snapshot string (read-only). */
function snapshotRepository(raw: string): OrderRepository {
  return createLocalOrderRepository({ getItem: () => raw || null, setItem: () => {}, removeItem: () => {} });
}

/** `null` while server rendering / before hydration. */
export function useDemoOrders(): DemoOrder[] | null {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  return useMemo(() => (raw === null ? null : snapshotRepository(raw).list()), [raw]);
}
