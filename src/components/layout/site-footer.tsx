import Link from "next/link";
import { PENDING, site } from "@/config/site";
import { getCatalog } from "@/repositories";

export async function SiteFooter() {
  const catalog = getCatalog();
  const [categories, collections] = await Promise.all([catalog.listCategories(), catalog.listCollections()]);
  return (
    <footer className="mt-24 border-t border-ink bg-paper">
      <div className="container-taller grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <p className="font-serif text-[2rem] leading-none tracking-[0.16em]">{site.wordmark}</p>
          <p className="mt-4 max-w-xs text-[0.875rem] leading-relaxed text-stone">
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
          <li className="text-stone">Dirección · {site.location.address ?? PENDING}</li>
          <li className="text-stone">Horarios · {site.hours ? "Ver en El local" : PENDING}</li>
          <li className="text-stone">Contacto · {site.contact.phone ?? site.contact.email ?? PENDING}</li>
        </FooterCol>
      </div>
      <div className="border-t border-rule">
        <div className="container-taller flex flex-col gap-2 py-5 text-[0.75rem] leading-relaxed text-stone md:flex-row md:justify-between md:gap-8">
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
      <h2 className="label border-b border-ink pb-2 text-stone">{title}</h2>
      <ul className="mt-3 space-y-1.5 text-[0.875rem]">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="inline-flex min-h-7 items-center hover:text-copper-text">
        {children}
      </Link>
    </li>
  );
}
