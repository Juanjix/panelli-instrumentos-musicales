import type { Spec } from "@/domain/types";

/** "Características" section. Missing values are shown as unavailable, never invented. */
export function ProductSpecs({ brand, model, specs }: { brand: string; model: string; specs: readonly Spec[] }) {
  return (
    <section aria-labelledby="caracteristicas" className="mt-20 grid gap-8 border-t border-ink pt-8 lg:grid-cols-12 lg:gap-x-10">
      <div className="lg:col-span-4">
        <h2 id="caracteristicas" className="font-serif text-h2">
          Características
        </h2>
        <p className="mt-4 max-w-[38ch] text-[0.875rem] leading-relaxed text-stone">
          Solo publicamos datos verificados. Lo que falta se completará con la ficha oficial del fabricante.
        </p>
      </div>
      <dl className="border-t border-rule lg:col-span-7 lg:col-start-6 lg:border-t-0">
        {[{ label: "Marca", value: brand }, { label: "Modelo", value: model }, ...specs].map((s) => (
          <div key={s.label} className="grid grid-cols-[minmax(8rem,40%)_1fr] gap-4 border-b border-rule py-3.5 text-[0.9375rem]">
            <dt className="text-stone">{s.label}</dt>
            <dd className={s.value ? "" : "text-stone italic"}>{s.value ?? "Dato no disponible"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
