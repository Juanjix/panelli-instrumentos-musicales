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
        className="h-11 w-full border border-ink bg-paper pr-12 pl-4 text-[0.9375rem] placeholder:text-stone focus:outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper-text [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="submit"
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink hover:text-copper-text"
        aria-label="Buscar"
      >
        <Search aria-hidden className="size-[18px]" strokeWidth={1.6} />
      </button>
    </form>
  );
}
