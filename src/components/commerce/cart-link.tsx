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
      className="-mr-2 flex min-h-11 min-w-11 items-center justify-center gap-2.5 px-2 text-[0.9375rem] font-medium hover:text-brand"
    >
      <span className="relative">
        <ShoppingBag aria-hidden className="size-5" strokeWidth={1.5} />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute -top-1.5 -right-2.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-red px-1 text-[0.6875rem] leading-none font-semibold text-white tabular"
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
