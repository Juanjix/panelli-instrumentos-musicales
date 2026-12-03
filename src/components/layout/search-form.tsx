import { Search } from "lucide-react";

export function SearchForm({ id, className = "" }: { id: string; className?: string }) {
  return (
    <form action="/productos" role="search" className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        Buscar productos
      </label>
      <input
        id={id}
        name="q"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder="Buscá por marca, modelo o categoría"
        className="h-11 w-full rounded-full border border-line bg-surface-raised pr-12 pl-5 text-[0.9375rem] transition-colors placeholder:text-muted hover:border-muted focus:outline-none focus-visible:border-ink focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="submit"
        className="absolute inset-y-0 right-1 grid w-11 place-items-center text-ink hover:text-brand"
        aria-label="Buscar"
      >
        <Search aria-hidden className="size-[18px]" strokeWidth={1.6} />
      </button>
    </form>
  );
}
