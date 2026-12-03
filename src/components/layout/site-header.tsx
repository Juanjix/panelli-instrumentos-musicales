import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { site } from "@/config/site";
import { getNavigation } from "@/lib/navigation";
import { DemoNotice } from "@/components/ui/demo-notice";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";
import { SearchForm } from "./search-form";

export async function SiteHeader() {
  const nav = await getNavigation();
  return (
    <>
      <DemoNotice />
      <header className="sticky top-0 z-30 border-b border-ink bg-paper">
        <div className="container-taller grid grid-cols-[auto_1fr_auto] items-center gap-x-3 py-2.5 lg:grid-cols-[minmax(12rem,1fr)_minmax(20rem,36rem)_minmax(12rem,1fr)] lg:gap-x-8 lg:py-4">
          <div className="flex items-center gap-1">
            <MobileNav categories={nav} />
            <Link href="/" className="flex items-baseline gap-3" aria-label={`${site.name}, inicio`}>
              <span className="font-serif text-[1.5rem] leading-none tracking-[0.16em] lg:text-[1.75rem]">
                {site.wordmark}
              </span>
              <span className="label hidden text-stone xl:inline">{site.descriptor}</span>
            </Link>
          </div>
          <SearchForm id="buscar-header" className="hidden lg:block" />
          <div className="flex items-center justify-end gap-1 lg:gap-5">
            <Link href="/local" className="hidden min-h-11 items-center text-[0.875rem] hover:text-copper-text lg:flex">
              El local
            </Link>
            <Link
              href="/carrito"
              className="-mr-2 flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 text-[0.875rem] hover:text-copper-text"
            >
              <ShoppingBag aria-hidden className="size-5" strokeWidth={1.5} />
              <span className="sr-only lg:not-sr-only">Carrito</span>
            </Link>
          </div>
          <SearchForm id="buscar-header-movil" className="col-span-3 mt-2 lg:hidden" />
        </div>
        <div className="hidden border-t border-rule lg:block">
          <MegaMenu categories={nav} />
        </div>
      </header>
    </>
  );
}
