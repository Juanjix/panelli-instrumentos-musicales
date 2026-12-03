/**
 * Demo order persistence.
 *
 * `OrderRepository` is the contract RFC-004 (administration) will read
 * from, so the admin sees orders created in the storefront. The current
 * implementation stores a versioned snapshot in the browser's
 * localStorage; a real backend can implement the same interface later.
 */
import { isDemoOrder, type DemoOrder } from "../domain/order.ts";

export interface OrderRepository {
  /**
   * Saves an order. Idempotent per `checkoutKey`: a repeated call for the
   * same checkout attempt returns the order already stored.
   */
  create(order: DemoOrder): { order: DemoOrder; created: boolean };
  get(id: string): DemoOrder | null;
  /** Newest first. Corrupt stored entries are skipped, never thrown. */
  list(): DemoOrder[];
  /** Removes every demo order (used by the admin demo reset). */
  clear(): void;
}

/** Minimal storage surface (window.localStorage or an in-memory fake). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const ORDERS_STORAGE_KEY = "panelli:demo-orders";
const STORE_VERSION = 1;
/** Keeps localStorage bounded during long demo sessions. */
const MAX_ORDERS = 50;

interface StoredOrders {
  version: typeof STORE_VERSION;
  orders: DemoOrder[];
}

function read(storage: KeyValueStorage): DemoOrder[] {
  try {
    const raw = storage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<StoredOrders>;
    if (parsed?.version !== STORE_VERSION || !Array.isArray(parsed.orders)) return [];
    return parsed.orders.filter(isDemoOrder);
  } catch {
    return [];
  }
}

export function createLocalOrderRepository(storage: KeyValueStorage): OrderRepository {
  return {
    create(order) {
      const orders = read(storage);
      const existing = orders.find((o) => o.checkoutKey === order.checkoutKey || o.id === order.id);
      if (existing) return { order: existing, created: false };
      const next: StoredOrders = {
        version: STORE_VERSION,
        orders: [order, ...orders].slice(0, MAX_ORDERS),
      };
      storage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      return { order, created: true };
    },
    get(id) {
      return read(storage).find((o) => o.id === id) ?? null;
    },
    list() {
      return read(storage).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    clear() {
      storage.removeItem(ORDERS_STORAGE_KEY);
    },
  };
}

/** Browser-only accessor. Returns null during server rendering. */
export function getOrderRepository(): OrderRepository | null {
  if (typeof window === "undefined") return null;
  try {
    return createLocalOrderRepository(window.localStorage);
  } catch {
    return null;
  }
}
