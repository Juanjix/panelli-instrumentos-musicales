import Link from "next/link";

export function NotFoundContent() {
  return (
    <div className="container-page py-20">
      <p className="label text-muted">Error 404</p>
      <h1 className="mt-4 font-display font-bold text-h1">No encontramos esta página.</h1>
      <p className="mt-4 max-w-[46ch] text-muted">Puede que el producto ya no esté en el catálogo de la demo o que el enlace sea incorrecto.</p>
      <Link href="/productos" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-brand px-7 text-[0.9375rem] font-semibold text-surface hover:bg-brand-deep">
        Ir al catálogo
      </Link>
    </div>
  );
}
