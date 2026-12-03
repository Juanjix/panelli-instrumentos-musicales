/** Small shared pieces for the admin, built on the Damero tokens (dense, operational). */

export const INPUT =
  "min-h-11 w-full border border-ink/70 bg-surface px-3 text-[0.9375rem] outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus aria-[invalid=true]:border-error";
export const SELECT = `${INPUT} pr-8`;
export const BTN_PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 bg-brand px-5 text-[0.9375rem] font-semibold text-surface hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-muted";
export const BTN_SECONDARY =
  "inline-flex min-h-11 items-center justify-center gap-2 border border-ink px-5 text-[0.9375rem] hover:bg-tile disabled:cursor-not-allowed disabled:text-muted";
export const TH = "border-b border-ink px-3 py-2 text-left text-[0.8125rem] font-medium text-muted";
export const TD = "border-b border-line px-3 py-2.5 align-middle";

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
        <h1 className="font-display font-semibold text-[clamp(1.875rem,1.5rem+1.2vw,2.5rem)] leading-none">{title}</h1>
        {description && <p className="mt-2 max-w-[70ch] text-[0.875rem] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Loading({ label = "Cargando datos de la demo…" }: { label?: string }) {
  return (
    <p className="py-10 text-muted" aria-busy="true">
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
      {hint && !error && <p className="mt-1 text-[0.75rem] text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-[0.8125rem] text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function PublicationBadge({ value }: { value: "published" | "draft" | "archived" }) {
  const label = { published: "Publicado", draft: "Borrador", archived: "Archivado" }[value];
  const cls =
    value === "published" ? "border-stock-ok text-stock-ok" : value === "draft" ? "border-muted text-muted" : "border-brand text-brand";
  return <span className={`inline-block border px-1.5 py-0.5 tabular text-[0.6875rem] whitespace-nowrap ${cls}`}>{label}</span>;
}

export function StockCell({ stock }: { stock: number }) {
  const cls = stock <= 0 ? "text-error" : stock <= 2 ? "text-stock-low" : "";
  return (
    <span className={`tabular ${cls}`}>
      {stock}
      {stock <= 0 ? <span className="ml-1 text-[0.75rem]">sin stock</span> : stock <= 2 ? <span className="ml-1 text-[0.75rem]">bajo</span> : null}
    </span>
  );
}
