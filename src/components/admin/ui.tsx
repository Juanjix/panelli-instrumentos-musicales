/** Small shared pieces for the admin, built on the Taller tokens. */

export const INPUT =
  "min-h-11 w-full border border-ink/70 bg-paper px-3 text-[0.9375rem] outline-offset-2 focus-visible:outline-2 focus-visible:outline-copper-text aria-[invalid=true]:border-copper-text";
export const SELECT = `${INPUT} pr-8`;
export const BTN_PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 bg-ink px-5 text-[0.9375rem] font-medium text-paper hover:bg-copper-text disabled:cursor-not-allowed disabled:bg-stone";
export const BTN_SECONDARY =
  "inline-flex min-h-11 items-center justify-center gap-2 border border-ink px-5 text-[0.9375rem] hover:bg-ivory disabled:cursor-not-allowed disabled:text-stone";
export const TH = "border-b border-ink px-3 py-2 text-left font-mono text-[0.6875rem] font-normal tracking-[0.04em] text-stone uppercase";
export const TD = "border-b border-rule px-3 py-2.5 align-middle";

export function AdminTitle({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
      <div>
        <h1 className="font-serif text-[clamp(1.875rem,1.5rem+1.2vw,2.5rem)] leading-none">{title}</h1>
        {description && <p className="mt-2 max-w-[70ch] text-[0.875rem] text-stone">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Loading({ label = "Cargando datos de la demo…" }: { label?: string }) {
  return (
    <p className="py-10 text-stone" aria-busy="true">
      {label}
    </p>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.8125rem] font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-[0.75rem] text-stone">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-[0.8125rem] text-copper-text">
          {error}
        </p>
      )}
    </div>
  );
}

export function PublicationBadge({ value }: { value: "published" | "draft" | "archived" }) {
  const label = { published: "Publicado", draft: "Borrador", archived: "Archivado" }[value];
  const cls =
    value === "published" ? "border-ok text-ok" : value === "draft" ? "border-stone text-stone" : "border-copper-text text-copper-text";
  return <span className={`inline-block border px-1.5 py-0.5 font-mono text-[0.6875rem] whitespace-nowrap ${cls}`}>{label}</span>;
}

export function StockCell({ stock }: { stock: number }) {
  const cls = stock <= 0 ? "text-copper-text" : stock <= 2 ? "text-copper-text/80" : "";
  return (
    <span className={`font-mono tabular ${cls}`}>
      {stock}
      {stock <= 0 ? <span className="ml-1 text-[0.75rem]">sin stock</span> : stock <= 2 ? <span className="ml-1 text-[0.75rem]">bajo</span> : null}
    </span>
  );
}
