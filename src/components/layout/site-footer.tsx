import Link from "next/link";
import { PENDING, site } from "@/config/site";
import { getCatalog } from "@/repositories";
import { BrandLogo } from "@/components/brand/brand-logo";

export async function SiteFooter() {
  const catalog = getCatalog();
  const [categories, collections] = await Promise.all([catalog.listCategories(), catalog.listCollections()]);
  return (
    <footer className="mt-24 bg-ink text-surface">
      {/* The floor edge: the one place the checker meets the dark. */}
      <div aria-hidden className="checker h-6 [--tile:0.75rem]" />
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <p>
            <span className="sr-only">{site.name}</span>
            <BrandLogo tone="crema" size="lg" />
          </p>
          <p className="mt-5 max-w-xs text-[0.9375rem] leading-relaxed text-muted-inverse">
            {site.descriptor} en {site.location.city}, {site.location.province}.
          </p>
        </div>
        <FooterCol title="Catálogo" className="lg:col-span-3">
          {categories.map((c) => (
            <FooterLink key={c.slug} href={`/categorias/${c.slug}`}>
              {c.name}
            </FooterLink>
          ))}
        </FooterCol>
        <FooterCol title="Colecciones" className="lg:col-span-2">
          {collections.map((c) => (
            <FooterLink key={c.slug} href={`/colecciones/${c.slug}`}>
              {c.title}
            </FooterLink>
          ))}
        </FooterCol>
        <FooterCol title="El local" className="lg:col-span-3">
          <FooterLink href="/local">Información del local</FooterLink>
          <FooterFact label="Dirección" value={site.location.address ?? PENDING} />
          <FooterFact label="Horarios" value={site.hours ? "Ver en El local" : PENDING} />
          <FooterFact label="Contacto" value={site.contact.phone ?? site.contact.email ?? PENDING} />
        </FooterCol>
      </div>
      <div className="border-t border-white/12">
        <div className="container-page flex flex-col gap-2 py-5 text-[0.8125rem] leading-relaxed text-muted-inverse md:flex-row md:justify-between md:gap-8">
          <p>{site.demo.notice}</p>
          <p className="md:max-w-md md:text-right">{site.demo.legal}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="font-display text-[1.0625rem] font-semibold tracking-[-0.01em] text-tile">{title}</h2>
      <ul className="mt-3 space-y-1.5 text-[0.9375rem]">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="inline-flex min-h-8 items-center text-surface/90 underline-offset-4 hover:text-white hover:underline">
        {children}
      </Link>
    </li>
  );
}

function FooterFact({ label, value }: { label: string; value: string }) {
  return (
    <li className="text-muted-inverse">
      {label}: <span className={value === PENDING ? "italic" : "text-surface/90"}>{value}</span>
    </li>
  );
}
