import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HomeBlock } from "@/data/mock/merchandising";
import type { Brand, Product } from "@/domain/types";
import { PENDING, site } from "@/config/site";
import { getCatalog } from "@/repositories";
import { formatARS, pad2, totalStock } from "@/lib/format";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductImage } from "@/components/media/product-image";
import { InstrumentArt } from "@/components/media/instrument-art";
import { Price } from "@/components/ui/price";
import { StockIndicator } from "@/components/ui/stock";

type Ctx = { products: readonly Product[]; brands: readonly Brand[] };
const brandName = (ctx: Ctx, slug: string) => ctx.brands.find((b) => b.slug === slug)?.name ?? "";
const findProduct = (ctx: Ctx, slug: string) => ctx.products.find((p) => p.slug === slug);

/** Renders one configured homepage block. */
export async function HomeBlockView({ block, index, ctx }: { block: HomeBlock; index: number; ctx: Ctx }) {
  switch (block.type) {
    case "hero":
      return <Hero block={block} ctx={ctx} />;
    case "category-index":
      return <CategoryIndex title={block.title} />;
    case "collection-rail":
      return <CollectionRail block={block} ctx={ctx} index={index} />;
    case "split":
      return <SplitCampaign block={block} ctx={ctx} />;
    case "spotlight":
      return <Spotlight block={block} ctx={ctx} />;
    case "collections-index":
      return <CollectionsIndex block={block} />;
    case "brands":
      return <Brands block={block} />;
    case "store":
      return <StoreIntro title={block.title} />;
  }
}

function SectionHead({ kicker, title, href, linkLabel }: { kicker: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-7 grid gap-y-3 lg:grid-cols-12 lg:gap-x-8">
      <p className="label pt-2 text-stone lg:col-span-2">{kicker}</p>
      <div className="flex items-end justify-between gap-6 lg:col-span-10">
        <h2 className="font-serif text-h2">{title}</h2>
        {href && (
          <Link href={href} className="inline-flex shrink-0 items-center gap-2 border-b border-copper pb-0.5 text-[0.875rem]">
            {linkLabel ?? "Ver todo"} <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
          </Link>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Hero({ block, ctx }: { block: Extract<HomeBlock, { type: "hero" }>; ctx: Ctx }) {
  const product = findProduct(ctx, block.productSlug);
  const image = product?.images[0];
  return (
    <section className="border-b border-ink">
      <div className="grid lg:grid-cols-12">
        <div className="container-taller flex flex-col justify-center py-12 sm:py-16 lg:col-span-7 lg:max-w-none lg:py-20 lg:pr-12 xl:pl-12">
          <p className="label text-stone">{block.overline}</p>
          <h1 className="mt-6 max-w-[14ch] font-serif text-display">
            {block.title} <em className="text-copper-text">{block.titleAccent}</em>
          </h1>
          <p className="mt-6 max-w-[38ch] text-[1.0625rem] leading-relaxed text-stone sm:text-[1.125rem]">{block.lead}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              href={block.primaryCta.href}
              className="inline-flex min-h-12 items-center gap-3 bg-ink px-6 text-[0.9375rem] font-medium text-paper hover:bg-copper-text"
            >
              {block.primaryCta.label} <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
            </Link>
            <Link href={block.secondaryCta.href} className="border-b border-copper pb-0.5 text-[0.9375rem]">
              {block.secondaryCta.label}
            </Link>
          </div>
        </div>
        {product && image?.kind === "illustration" && (
          <figure className="relative flex min-h-[26rem] flex-col bg-ivory sm:min-h-[32rem] lg:col-span-5 lg:min-h-[38rem]">
            <div className="relative flex-1">
              <InstrumentArt
                art={image.art}
                view="full"
                palette={image.palette}
                id={`hero-${image.id}`}
                label={image.alt}
                rotate={-18}
                className="absolute inset-0 h-full w-full py-6"
              />
              <span className="label absolute top-4 right-4 border border-rule bg-paper/90 px-1.5 py-1 text-[0.5625rem] text-stone">
                Ilustración temporal
              </span>
            </div>
            <figcaption className="mx-5 flex items-baseline justify-between gap-4 border-t border-ink py-3 font-mono text-[0.75rem] text-stone sm:mx-8">
              <Link href={`/productos/${product.slug}`} className="hover:text-ink">
                Fig. 01 — {brandName(ctx, product.brandSlug)} {product.model}
              </Link>
              <span className="tabular text-ink">{formatARS(product.price)}</span>
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}

async function CategoryIndex({ title }: { title: string }) {
  const categories = (await getCatalog().listCategories()).filter((c) => c.productCount > 0);
  return (
    <section className="container-taller py-14 sm:py-16">
      <div className="grid gap-y-5 lg:grid-cols-12 lg:gap-x-8">
        <h2 className="label pt-2 text-stone lg:col-span-2">{title}</h2>
        <ol className="grid border-t border-ink sm:grid-cols-2 sm:gap-x-10 lg:col-span-10">
          {categories.map((c, i) => (
            <li key={c.slug} className="border-b border-rule">
              <Link
                href={`/categorias/${c.slug}`}
                className="group grid min-h-16 grid-cols-[2.5rem_1fr_auto] items-baseline py-4"
              >
                <span className="font-mono text-[0.6875rem] text-stone">{pad2(i + 1)}</span>
                <span className="font-serif text-[1.625rem] leading-tight tracking-[-0.01em] group-hover:text-copper-text group-hover:italic sm:text-[1.875rem]">
                  {c.name}
                </span>
                <span className="font-mono text-[0.6875rem] text-stone tabular">
                  {pad2(c.productCount)}
                  <span className="sr-only"> productos</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

async function CollectionRail({
  block,
  ctx,
}: {
  block: Extract<HomeBlock, { type: "collection-rail" }>;
  ctx: Ctx;
  index: number;
}) {
  const data = await getCatalog().getCollection(block.collectionSlug);
  if (!data) return null;
  const items = data.products.slice(0, 4);
  return (
    <section className="container-taller border-t border-rule py-14 sm:py-16">
      <SectionHead
        kicker={block.kicker}
        title={block.title}
        href={`/colecciones/${data.collection.slug}`}
        linkLabel={`Ver los ${data.products.length}`}
      />
      <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:ml-[calc((100%+2rem)/6)] lg:grid-cols-4">
        {items.map((p) => (
          <li key={p.id} className="w-[68vw] shrink-0 snap-start xs:w-[56vw] sm:w-auto">
            <ProductCard product={p} brand={{ name: brandName(ctx, p.brandSlug) }} sizes="(min-width: 64rem) 18vw, (min-width: 40rem) 45vw, 68vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SplitCampaign({ block, ctx }: { block: Extract<HomeBlock, { type: "split" }>; ctx: Ctx }) {
  const product = findProduct(ctx, block.productSlug);
  const image = product?.images[0];
  const ink = block.tone === "ink";
  return (
    <section className={`border-y border-ink ${ink ? "bg-ink text-paper" : "bg-ivory"}`}>
      <div className="grid lg:grid-cols-2">
        <div className={`relative min-h-[22rem] sm:min-h-[28rem] ${block.imageSide === "right" ? "lg:order-2" : ""} ${ink ? "bg-[#1f1e1b]" : "bg-ivory-deep"}`}>
          {image?.kind === "illustration" && (
            <InstrumentArt
              art={image.art}
              view={block.imageSide === "right" ? "full" : "full"}
              palette={image.palette}
              id={`split-${image.id}`}
              label={image.alt}
              rotate={block.imageSide === "left" ? -12 : 0}
              className={`absolute inset-0 h-full w-full p-8 ${ink ? "[&_*]:stroke-[#EDEAE1]" : ""}`}
            />
          )}
          <span className={`label absolute bottom-3 left-3 border px-1.5 py-1 text-[0.5625rem] ${ink ? "border-white/20 text-ivory/70" : "border-rule bg-paper/90 text-stone"}`}>
            Ilustración temporal
          </span>
        </div>
        <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16 lg:py-20">
          <p className={`label ${ink ? "text-ivory/70" : "text-stone"}`}>{block.kicker}</p>
          <h2 className="mt-4 font-serif text-h1">{block.title}</h2>
          <p className={`mt-5 max-w-[42ch] text-[1.0625rem] leading-relaxed ${ink ? "text-ivory/80" : "text-stone"}`}>{block.body}</p>
          <Link
            href={block.cta.href}
            className={`mt-8 inline-flex min-h-12 w-fit items-center gap-3 px-6 text-[0.9375rem] font-medium ${
              ink ? "bg-paper text-ink hover:bg-ivory" : "bg-ink text-paper hover:bg-copper-text"
            }`}
          >
            {block.cta.label} <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Spotlight({ block, ctx }: { block: Extract<HomeBlock, { type: "spotlight" }>; ctx: Ctx }) {
  const product = findProduct(ctx, block.productSlug);
  if (!product) return null;
  const known = product.specs.filter((s) => s.value).slice(0, 4);
  return (
    <section className="container-taller border-t border-rule py-14 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-8">
        <p className="label pt-2 text-stone lg:col-span-2">{block.kicker}</p>
        <div className="lg:col-span-5">
          {product.images[0] && (
            <ProductImage asset={product.images[0]} sizes="(min-width: 64rem) 40vw, 100vw" />
          )}
        </div>
        <div className="flex flex-col lg:col-span-5 lg:pl-6">
          <p className="label text-stone">{brandName(ctx, product.brandSlug)}</p>
          <h2 className="mt-3 font-serif text-h1">{product.model}</h2>
          <p className="mt-5 max-w-[44ch] text-[1.0625rem] leading-relaxed text-stone">{product.summary}</p>
          <dl className="mt-8 border-t border-ink">
            {known.map((s) => (
              <div key={s.label} className="grid grid-cols-[10rem_1fr] gap-4 border-b border-rule py-3 text-[0.9375rem]">
                <dt className="text-stone">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <Price value={product.price} className="text-[1.25rem]" />
            <StockIndicator stock={totalStock(product)} />
          </div>
          <Link
            href={`/productos/${product.slug}`}
            className="mt-8 inline-flex min-h-12 w-fit items-center gap-3 bg-ink px-6 text-[0.9375rem] font-medium text-paper hover:bg-copper-text"
          >
            Ver ficha completa <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
          </Link>
        </div>
      </div>
    </section>
  );
}

async function CollectionsIndex({ block }: { block: Extract<HomeBlock, { type: "collections-index" }> }) {
  const collections = await getCatalog().listCollections();
  return (
    <section className="container-taller border-t border-rule py-14 sm:py-16">
      <SectionHead kicker={block.kicker} title={block.title} />
      <ul className="grid border-t border-ink sm:grid-cols-2 sm:gap-x-8 lg:ml-[calc((100%+2rem)/6)] lg:grid-cols-3">
        {collections.map((c, i) => (
          <li key={c.slug} className="border-b border-rule">
            <Link href={`/colecciones/${c.slug}`} className="group flex min-h-36 flex-col py-6">
              <span className="font-mono text-[0.6875rem] text-stone">
                {pad2(i + 1)} · {c.productCount} productos
              </span>
              <span className="mt-3 font-serif text-[1.625rem] leading-tight group-hover:text-copper-text">{c.title}</span>
              <span className="mt-2 text-[0.875rem] leading-relaxed text-stone">{c.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Brands({ block }: { block: Extract<HomeBlock, { type: "brands" }> }) {
  const brands = await getCatalog().listBrands();
  return (
    <section className="container-taller border-t border-rule py-14 sm:py-16">
      <SectionHead kicker={block.kicker} title={block.title} href="/productos" linkLabel="Todo el catálogo" />
      <ul className="flex flex-wrap gap-x-8 gap-y-3 border-t border-ink pt-6 lg:ml-[calc((100%+2rem)/6)]">
        {brands.map((b) => (
          <li key={b.slug}>
            <Link href={`/productos?marca=${b.slug}`} className="group inline-flex min-h-11 items-baseline gap-2">
              <span className="font-serif text-[1.75rem] leading-none tracking-[-0.01em] group-hover:text-copper-text group-hover:italic sm:text-[2.125rem]">
                {b.name}
              </span>
              <sup className="font-mono text-[0.625rem] text-stone">{b.productCount}</sup>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-[0.75rem] text-stone lg:ml-[calc((100%+2rem)/6)]">
        Marcas de demostración. No implican una relación comercial confirmada con el local.
      </p>
    </section>
  );
}

function StoreIntro({ title }: { title: string }) {
  const rows: [string, string][] = [
    ["Ciudad", `${site.location.city}, ${site.location.province}`],
    ["Dirección", site.location.address ?? PENDING],
    ["Horarios", site.hours ? site.hours.map((h) => `${h.days} ${h.time}`).join(" · ") : PENDING],
    ["Contacto", site.contact.phone ?? site.contact.email ?? PENDING],
  ];
  return (
    <section className="mt-10 bg-ivory">
      <div className="container-taller grid gap-10 py-14 sm:py-20 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <p className="label text-stone">{title}</p>
          <h2 className="mt-4 font-serif text-h1">
            Una tienda de instrumentos en {site.location.city}.
          </h2>
          <Link href="/local" className="mt-7 inline-flex items-center gap-2 border-b border-copper pb-0.5 text-[0.9375rem]">
            Información del local <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
          </Link>
        </div>
        <dl className="border-t border-ink lg:col-span-6 lg:col-start-7">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-[#CFCABB] py-3.5 text-[0.9375rem]">
              <dt className="label pt-1 text-stone">{k}</dt>
              <dd className={v === PENDING ? "text-stone italic" : ""}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
