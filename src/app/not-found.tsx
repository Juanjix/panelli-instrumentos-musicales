import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-taller py-20">
      <p className="label text-stone">Error 404</p>
      <h1 className="mt-4 font-serif text-h1">No encontramos esta página.</h1>
      <p className="mt-4 max-w-[46ch] text-stone">Puede que el producto ya no esté en el catálogo de la demo o que el enlace sea incorrecto.</p>
      <Link href="/productos" className="mt-8 inline-flex min-h-12 items-center bg-ink px-6 text-[0.9375rem] font-medium text-paper">
        Ir al catálogo
      </Link>
    </div>
  );
}
