"use client";

import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { getOrderRepository } from "@/repositories/orders";
import { useCartStore } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";
import { notifyOrdersChanged } from "@/stores/orders-store";

/**
 * Restores the original demo: removes only this app's keys (catalogue
 * overlay, demo orders, cart). Never calls localStorage.clear().
 */
export function ResetDemo() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [done, setDone] = useState<string | null>(null);

  function reset() {
    const result = useCatalogStore.getState().reset();
    try {
      getOrderRepository()?.clear();
    } catch {
      /* reported below through the catalogue result */
    }
    useCartStore.getState().clear();
    notifyOrdersChanged();
    dialog.current?.close();
    setDone(result.ok ? "Listo: restablecimos el catálogo original y borramos pedidos y carrito de la demo." : result.error);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDone(null);
          dialog.current?.showModal();
        }}
        className="inline-flex min-h-10 items-center gap-2 border border-surface/40 px-3 text-[0.8125rem] whitespace-nowrap hover:border-surface"
      >
        <RotateCcw aria-hidden className="size-4" strokeWidth={1.6} />
        Restablecer datos de demostración
      </button>
      <div role="status" aria-live="polite" className="sr-only">
        {done}
      </div>
      {done && (
        <p className="fixed right-4 bottom-4 z-50 max-w-sm border border-ink bg-surface p-4 text-[0.875rem] text-ink shadow-[4px_4px_0_0_#161614]" data-testid="reset-done">
          {done}
          <button type="button" onClick={() => setDone(null)} className="ml-3 underline underline-offset-2">
            Cerrar
          </button>
        </p>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="reset-title"
        className="m-auto w-[min(92vw,30rem)] border border-ink bg-surface p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="p-6">
          <h2 id="reset-title" className="font-display font-semibold text-[1.5rem]">
            ¿Restablecer la demo?
          </h2>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            Se vuelve al catálogo original y se borran, solo en este navegador, los productos creados o editados, los
            pedidos de demostración y el carrito. No afecta otros datos del navegador.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 border border-ink px-5 text-[0.9375rem]">
              Cancelar
            </button>
            <button type="button" onClick={reset} className="min-h-11 bg-brand px-5 text-[0.9375rem] font-medium text-surface">
              Sí, restablecer
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
