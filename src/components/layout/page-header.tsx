import Link from "next/link";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación">
      <ol className="flex flex-wrap items-center gap-x-2 font-mono text-[0.6875rem] tracking-[0.03em] text-stone">
        {items.map((c, i) => (
          <li key={c.label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {c.href ? (
              <Link href={c.href} className="inline-flex min-h-8 items-center hover:text-ink">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({
  crumbs,
  title,
  description,
  count,
}: {
  crumbs: Crumb[];
  title: string;
  description?: string;
  /** A number, or a node that renders it (e.g. a client count). */
  count?: number | React.ReactNode;
}) {
  return (
    <div className="pt-6 pb-7 sm:pt-8">
      <Breadcrumbs items={crumbs} />
      <div className="mt-4 grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
        <h1 className="font-serif text-h1 lg:col-span-8">
          {title}
          {count !== undefined && (
            <sup className="ml-3 align-top font-mono text-[0.8125rem] tracking-normal text-stone">
              {typeof count === "number" ? String(count).padStart(2, "0") : count}
            </sup>
          )}
        </h1>
        {description && <p className="max-w-[46ch] text-[0.9375rem] leading-relaxed text-stone lg:col-span-4">{description}</p>}
      </div>
    </div>
  );
}
