"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { totalUnits } from "@/domain/cart";
import { useCartStore } from "@/stores/cart-store";

/** Header cart entry with the total-unit counter. */
export function CartLink() {
  const units = useCartStore((s) => totalUnits(s.lines));
  const hydrated = useCartStore((s) => s.hydrated);
  const count = hydrated ? units : 0;
  const label = count === 0 ? "Carrito, vacío" : `Carrito, ${count} ${count === 1 ? "unidad" : "unidades"}`;
  return (
    <Link
      href="/carrito"
      aria-label={label}
      data-testid="cart-link"
      data-count={count}
      className="-mr-2 flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 text-[0.875rem] hover:text-copper-text"
    >
      <span className="relative">
        <ShoppingBag aria-hidden className="size-5" strokeWidth={1.5} />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute -top-1.5 -right-2 grid h-4 min-w-4 place-items-center bg-copper-text px-1 font-mono text-[0.625rem] leading-none text-paper tabular"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </span>
      <span aria-hidden className="hidden lg:inline">
        Carrito
      </span>
    </Link>
  );
}
