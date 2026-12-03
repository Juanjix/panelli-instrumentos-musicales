import Link from "next/link";
import { site } from "@/config/site";
import { getNavigation } from "@/lib/navigation";
import { DemoNotice } from "@/components/ui/demo-notice";
import { BrandLogo } from "@/components/brand/brand-logo";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";
import { SearchForm } from "./search-form";
import { CartLink } from "@/components/commerce/cart-link";

export async function SiteHeader() {
  const nav = await getNavigation();
  return (
    <>
      <DemoNotice />
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm supports-[backdrop-filter]:bg-surface/90">
        <div className="container-page grid grid-cols-[auto_1fr_auto] items-center gap-x-3 py-2.5 lg:grid-cols-[minmax(12rem,1fr)_minmax(20rem,34rem)_minmax(12rem,1fr)] lg:gap-x-8 lg:py-3.5">
          <div className="flex items-center gap-1">
            <MobileNav categories={nav} brand={<BrandLogo kind="lira" size="sm" />} />
            <Link href="/" className="flex min-h-11 items-center" aria-label={`${site.name}, inicio`}>
              <BrandLogo size="md" className="max-lg:h-8" />
            </Link>
          </div>
          <SearchForm id="buscar-header" className="hidden lg:block" />
          <div className="flex items-center justify-end gap-1 lg:gap-6">
            <Link
              href="/local"
              className="hidden min-h-11 items-center text-[0.9375rem] font-medium hover:text-brand lg:flex"
            >
              El local
            </Link>
            <CartLink />
          </div>
          <SearchForm id="buscar-header-movil" className="col-span-3 mt-2 lg:hidden" />
        </div>
        <div className="hidden lg:block">
          <MegaMenu categories={nav} />
        </div>
      </header>
    </>
  );
}
