import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { HomeBlock } from "@/data/mock/merchandising";
import type { Brand, Product } from "@/domain/types";
import { PENDING, site } from "@/config/site";
import { getCatalog } from "@/repositories";
import { totalStock } from "@/lib/format";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductImage } from "@/components/media/product-image";
import { InstrumentArt } from "@/components/media/instrument-art";
import { StorePhotoImage } from "@/components/media/store-photo";
import { storePhotos } from "@/data/store-photos";
import { Price } from "@/components/ui/price";
import { StockIndicator } from "@/components/ui/stock";
import { HeroMotion } from "@/components/motion/hero-motion";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { EffectiveCount } from "@/components/catalog/effective-count";
import { EffectiveProductList } from "@/components/catalog/effective-product-list";

type Ctx = { products: readonly Product[]; brands: readonly Brand[] };
const brandName = (ctx: Ctx, slug: string) => ctx.brands.find((b) => b.slug === slug)?.name ?? "";
const findProduct = (ctx: Ctx, slug: string) => ctx.products.find((p) => p.slug === slug);

/** Shared interaction styles. Primary actions are burgundy pills. */
const ARROW = "size-4 transition-transform duration-200 ease-taller group-hover/link:translate-x-1";
const TEXT_LINK =
  "group/link inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-red decoration-2 underline-offset-[6px] transition-colors duration-200 hover:text-brand";
const PRIMARY =
  "group/link inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-brand px-7 font-semibold text-surface transition-colors duration-200 ease-taller hover:bg-brand-deep";
const PRIMARY_ON_DARK =
  "group/link inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-surface px-7 font-semibold text-ink transition-colors duration-200 ease-taller hover:bg-tile";

/** Renders one configured homepage block. */
export async function HomeBlockView({ block, ctx }: { block: HomeBlock; index: number; ctx: Ctx }) {
  switch (block.type) {
    case "hero":
      return <Hero block={block} ctx={ctx} />;
    case "category-index":
      return <CategoryBoard title={block.title} />;
    case "collection-rail":
      return <CollectionRail block={block} ctx={ctx} />;
    case "split":
      return <SplitCampaign block={block} ctx={ctx} />;
    case "spotlight":
      return <Spotlight block={block} ctx={ctx} />;
    case "collections-index":
      return <CollectionsIndex block={block} />;
    case "brands":
      return <Brands block={block} />;
    case "store":
      return <StoreIntro block={block} />;
  }
}

function SectionHead({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: React.ReactNode }) {
  return (
    <ScrollReveal variant="heading" className="mb-8 flex items-end justify-between gap-6">
      <h2 className="overflow-hidden pb-1 font-display text-h2 font-semibold">
        <span data-anim className="block">
          {title}
        </span>
      </h2>
      {href && (
        <Link href={href} className={`${TEXT_LINK} shrink-0 text-[0.9375rem]`}>
          {linkLabel ?? "Ver todo"}
          <ArrowRight aria-hidden className={ARROW} strokeWidth={1.8} />
        </Link>
      )}
    </ScrollReveal>
  );
}

/* ------------------------------------------------------------------ */
/* Hero: the salon itself, the night sign, and the floor under them.   */
/* ------------------------------------------------------------------ */

function Hero({ block, ctx }: { block: Extract<HomeBlock, { type: "hero" }>; ctx: Ctx }) {
  const photo = block.photo ? storePhotos[block.photo] : undefined;
  const sign = storePhotos.fachada;
  const product = findProduct(ctx, block.productSlug);
  const image = product?.images[0];
  // "Guitarras, amplificadores y" + "todo lo que suena." -> three set lines.
  const lines = [...block.title.split(/(?<=,)\s+/), block.titleAccent];
  return (
    <HeroMotion className="relative overflow-hidden">
      <div className="grid lg:min-h-[min(calc(100svh-8.5rem),50rem)] lg:grid-cols-12">
        {/* Media first on phones: the store is the first thing you see. */}
        <div data-hero="media" className="relative lg:order-2 lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden bg-tile sm:aspect-[16/10] lg:absolute lg:inset-0 lg:bottom-6 lg:aspect-auto">
            <div data-hero="photo" className="absolute inset-0 lg:-inset-y-[4%]">
              {photo ? (
                <StorePhotoImage photo={photo} sizes="(min-width: 64rem) 50vw, 100vw" priority />
              ) : (
                product &&
                image?.kind === "illustration" && (
                  <InstrumentArt
                    art={image.art}
                    view="full"
                    palette={image.palette}
                    id={`hero-${image.id}`}
                    label={image.alt}
                    className="h-full w-full p-10"
                  />
                )
              )}
            </div>
            {photo && (
              <Link
                href="/local"
                data-hero="sign"
                data-anim
                className="group/sign absolute right-3 bottom-3 w-[34%] max-w-[13rem] border-[5px] border-surface bg-ink shadow-[0_14px_30px_-12px_rgb(23_23_23/0.55)] sm:right-5 sm:bottom-5 lg:right-auto lg:bottom-10 lg:left-8 lg:border-[6px]"
              >
                <span className="relative block aspect-[385/330] overflow-hidden">
                  <StorePhotoImage
                    photo={sign}
                    sizes="13rem"
                    className="transition-transform duration-500 ease-taller group-hover/sign:scale-[1.04]"
                  />
                </span>
                <span className="sr-only">Conocé el local</span>
              </Link>
            )}
          </div>
          {/* The floor: one row of tiles laid under the photo. */}
          <div
            aria-hidden
            data-hero="floor"
            data-anim
            className="checker h-3 origin-left [--tile:0.75rem] lg:absolute lg:inset-x-0 lg:bottom-0 lg:h-6"
          />
        </div>

        <div className="container-page relative z-10 flex flex-col justify-center py-9 sm:py-12 lg:order-1 lg:col-span-6 lg:max-w-none lg:py-16 lg:pr-12 xl:pl-12">
          <div data-hero="text">
            <h1 className="font-display text-display font-bold lg:text-[clamp(3rem,4.5vw,4.75rem)]">
              {lines.map((l) => (
                <span key={l} className="block overflow-hidden pb-[0.06em]">
                  <span data-hero="line" data-hero-copy data-anim className="block">
                    {l}
                  </span>
                </span>
              ))}
            </h1>
            <p
              data-hero="lead"
              data-hero-copy
              data-anim
              className="mt-6 max-w-[38ch] text-[1.0625rem] leading-relaxed text-muted sm:text-[1.1875rem]"
            >
              {block.lead} En {site.location.city}.
            </p>
            <div className="mt-8 flex flex-col gap-3 xs:flex-row xs:flex-wrap xs:items-center xs:gap-x-7">
              <Link data-hero="cta" data-anim href={block.primaryCta.href} className={`${PRIMARY} text-[1rem]`}>
                {block.primaryCta.label}
                <ArrowRight aria-hidden className={ARROW} strokeWidth={1.8} />
              </Link>
              <Link
                data-hero="cta"
                data-anim
                href={block.secondaryCta.href}
                className={`${TEXT_LINK} justify-center text-[1rem]`}
              >
                {block.secondaryCta.label}
              </Link>
            </div>
            {photo && (
              <p data-hero="caption" className="mt-10 hidden text-[0.875rem] text-muted lg:block">
                <Link href="/local" className="group/link inline-flex items-center gap-1.5 hover:text-ink">
                  {photo.caption}, {site.location.city}
                  <ArrowUpRight
                    aria-hidden
                    className="size-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                    strokeWidth={1.8}
                  />
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </HeroMotion>
  );
}

/* ------------------------------------------------------------------ */
/* Category board: the floor pattern, light, as navigation.            */
/* ------------------------------------------------------------------ */

async function CategoryBoard({ title }: { title: string }) {
  const categories = (await getCatalog().listCategories()).filter((c) => c.productCount > 0);
  // Checker parity per layout: 2 columns on phones/tablets, 4 on desktop.
  const tone = (i: number, cols: number) => (Math.floor(i / cols) + (i % cols)) % 2 === 0;
  return (
    <section className="container-page pt-16 pb-6 sm:pt-20">
      <SectionHead title={title} href="/productos" linkLabel="Todo el catálogo" />
      <ScrollReveal variant="fade">
        <ul className="grid grid-cols-2 border border-tile-deep lg:grid-cols-4">
          {categories.map((c, i) => (
            <li key={c.slug} data-anim className="flex">
              <Link
                href={`/categorias/${c.slug}`}
                className={`group flex min-h-32 w-full flex-col justify-between gap-6 p-4 transition-colors duration-200 hover:bg-brand hover:text-surface focus-visible:bg-brand focus-visible:text-surface focus-visible:outline-offset-[-4px] sm:min-h-40 sm:p-6 lg:min-h-44 ${
                  tone(i, 2) ? "bg-tile" : "bg-surface-raised"
                } ${tone(i, 4) ? "lg:bg-tile" : "lg:bg-surface-raised"}`}
              >
                <span className="font-display text-[1.3125rem] leading-[1.05] font-semibold tracking-[-0.02em] sm:text-[1.75rem]">
                  {c.name}
                </span>
                <span className="flex items-center justify-between gap-2 text-[0.875rem] text-muted transition-colors group-hover:text-surface/85 group-focus-visible:text-surface/85">
                  <span className="tabular">
                    <EffectiveCount fallback={c.productCount} category={c.slug} pad={false} /> productos
                  </span>
                  <ArrowRight
                    aria-hidden
                    strokeWidth={1.8}
                    className="size-4 -translate-x-1 opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </ScrollReveal>
    </section>
  );
}

async function CollectionRail({ block, ctx }: { block: Extract<HomeBlock, { type: "collection-rail" }>; ctx: Ctx }) {
  const data = await getCatalog().getCollection(block.collectionSlug);
  if (!data) return null;
  const items = data.products.slice(0, 4);
  const listClassName =
    "no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-4";
  const itemClassName = "w-[68vw] shrink-0 snap-start xs:w-[56vw] sm:w-auto";
  const sizes = "(min-width: 64rem) 22vw, (min-width: 40rem) 45vw, 68vw";
  return (
    <section className="container-page py-14 sm:py-16">
      <SectionHead
        title={block.title}
        href={`/colecciones/${data.collection.slug}`}
        linkLabel={
          <>
            Ver los <EffectiveCount fallback={data.products.length} rule={data.collection.rule} pad={false} />
          </>
        }
      />
      <ScrollReveal variant="products">
        <EffectiveProductList
          rule={data.collection.rule}
          limit={4}
          listClassName={listClassName}
          itemClassName={itemClassName}
          sizes={sizes}
        >
          <ul className={listClassName}>
            {items.map((p) => (
              <li key={p.id} data-anim className={itemClassName}>
                <ProductCard product={p} brand={{ name: brandName(ctx, p.brandSlug) }} sizes={sizes} />
              </li>
            ))}
          </ul>
        </EffectiveProductList>
      </ScrollReveal>
    </section>
  );
}

function SplitCampaign({ block, ctx }: { block: Extract<HomeBlock, { type: "split" }>; ctx: Ctx }) {
  const product = findProduct(ctx, block.productSlug);
  const image = product?.images[0];
  const photo = block.photo ? storePhotos[block.photo] : undefined;
  const ink = block.tone === "ink";
  return (
    <ScrollReveal as="section" variant="campaign" className={`my-10 ${ink ? "bg-ink text-surface" : "bg-tile"}`}>
      <div className="grid lg:grid-cols-2">
        <div
          data-anim-mask
          className={`relative min-h-[20rem] overflow-hidden sm:min-h-[28rem] lg:min-h-[38rem] ${block.imageSide === "right" ? "lg:order-2" : ""} ${ink ? "bg-ink-raised" : "bg-tile-deep"}`}
        >
          {photo && (
            <div data-anim-zoom className="absolute inset-0">
              <div data-parallax="8" className="absolute -inset-y-[5%] inset-x-0">
                <StorePhotoImage photo={photo} sizes="(min-width: 64rem) 50vw, 100vw" />
              </div>
            </div>
          )}
          {!photo && image?.kind === "illustration" && (
            <div data-anim-zoom className="absolute inset-0">
              <div data-parallax="8" className="absolute -inset-y-[5%] inset-x-0">
                <InstrumentArt
                  art={image.art}
                  view="full"
                  palette={image.palette}
                  id={`split-${image.id}`}
                  label={image.alt}
                  rotate={block.imageSide === "left" ? -12 : 0}
                  className="h-full w-full p-8"
                />
              </div>
            </div>
          )}
          {photo ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-ink/75 px-3 py-1 text-[0.75rem] text-surface">
              {photo.caption}
            </span>
          ) : (
            <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-3 py-1 text-[0.75rem] text-muted">
              Ilustración temporal
            </span>
          )}
        </div>
        <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16 lg:py-20">
          <h2 data-anim className="font-display text-h1 font-bold">
            {block.title}
          </h2>
          <p
            data-anim
            className={`mt-5 max-w-[42ch] text-[1.0625rem] leading-relaxed ${ink ? "text-muted-inverse" : "text-muted"}`}
          >
            {block.body}
          </p>
          <div data-anim className="mt-8">
            <Link href={block.cta.href} className={`${ink ? PRIMARY_ON_DARK : PRIMARY} text-[0.9375rem]`}>
              {block.cta.label}
              <ArrowRight aria-hidden className={ARROW} strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
}

/** One product as a spec sheet: the hierarchy the product page also uses. */
function Spotlight({ block, ctx }: { block: Extract<HomeBlock, { type: "spotlight" }>; ctx: Ctx }) {
  const product = findProduct(ctx, block.productSlug);
  if (!product) return null;
  const known = product.specs.filter((s) => s.value).slice(0, 4);
  return (
    <ScrollReveal as="section" variant="campaign" className="container-page py-14 sm:py-16">
      <div className="grid gap-8 border border-line bg-surface-raised lg:grid-cols-12 lg:gap-0">
        <div className="lg:col-span-6 lg:border-r lg:border-line">
          {product.images[0] && (
            <div data-anim-mask className="overflow-hidden">
              <div data-anim-zoom>
                <ProductImage asset={product.images[0]} sizes="(min-width: 64rem) 46vw, 100vw" />
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col px-5 pb-8 lg:col-span-6 lg:p-12">
          <p data-anim className="text-[0.9375rem] font-medium text-muted">
            {brandName(ctx, product.brandSlug)}
          </p>
          <h2 data-anim className="mt-1 font-display text-h1 font-bold">
            {product.model}
          </h2>
          <p data-anim className="mt-4 max-w-[44ch] text-[1.0625rem] leading-relaxed text-muted">
            {product.summary}
          </p>
          <dl data-anim className="mt-8 border-t border-ink">
            {known.map((s) => (
              <div key={s.label} className="grid grid-cols-[minmax(7rem,10rem)_1fr] gap-4 border-b border-line py-3 text-[0.9375rem]">
                <dt className="text-muted">{s.label}</dt>
                <dd className="font-medium">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div data-anim className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Price value={product.price} className="text-[1.75rem] font-semibold tracking-[-0.02em]" />
            <StockIndicator stock={totalStock(product)} />
          </div>
          <div data-anim className="mt-7">
            <Link href={`/productos/${product.slug}`} className={`${PRIMARY} text-[0.9375rem]`}>
              Ver ficha completa
              <ArrowRight aria-hidden className={ARROW} strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
}

async function CollectionsIndex({ block }: { block: Extract<HomeBlock, { type: "collections-index" }> }) {
  const collections = await getCatalog().listCollections();
  return (
    <section className="container-page py-14 sm:py-16">
      <SectionHead title={block.title} />
      <ScrollReveal variant="fade">
        <ul className="grid border-t border-ink sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
          {collections.map((c) => (
            <li key={c.slug} data-anim className="border-b border-line">
              <Link href={`/colecciones/${c.slug}`} className="group flex min-h-32 flex-col py-6 focus-visible:outline-offset-[-2px]">
                <span className="flex items-baseline justify-between gap-3 font-display text-[1.5rem] leading-tight font-semibold tracking-[-0.02em] transition-colors duration-200 group-hover:text-brand">
                  {c.title}
                  <span className="shrink-0 font-sans text-[0.875rem] font-medium tracking-normal text-muted tabular">
                    {c.productCount} productos
                  </span>
                </span>
                <span className="mt-2 max-w-[48ch] text-[0.9375rem] leading-relaxed text-muted">{c.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </ScrollReveal>
    </section>
  );
}

async function Brands({ block }: { block: Extract<HomeBlock, { type: "brands" }> }) {
  const brands = await getCatalog().listBrands();
  return (
    <section className="container-page py-14 sm:py-16">
      <SectionHead title={block.title} href="/productos" linkLabel="Todo el catálogo" />
      <ScrollReveal variant="list">
        <ul className="flex flex-wrap gap-x-9 gap-y-2 border-t border-ink pt-6">
          {brands.map((b) => (
            <li key={b.slug} data-anim>
              <Link href={`/productos?marca=${b.slug}`} className="group inline-flex min-h-12 items-baseline gap-1.5">
                <span className="font-display text-[1.625rem] leading-none font-semibold tracking-[-0.025em] transition-colors duration-200 group-hover:text-brand sm:text-[2rem]">
                  {b.name}
                </span>
                <sup className="text-[0.75rem] font-medium text-muted tabular">{b.productCount}</sup>
              </Link>
            </li>
          ))}
        </ul>
      </ScrollReveal>
      <p className="mt-6 text-[0.8125rem] text-muted">
        Marcas de demostración. No implican una relación comercial confirmada con el local.
      </p>
    </section>
  );
}

function StoreIntro({ block }: { block: Extract<HomeBlock, { type: "store" }> }) {
  const photo = block.photo ? storePhotos[block.photo] : undefined;
  const rows: [string, string][] = [
    ["Ciudad", `${site.location.city}, ${site.location.province}`],
    ["Dirección", site.location.address ?? PENDING],
    ["Horarios", site.hours ? site.hours.map((h) => `${h.days} ${h.time}`).join(", ") : PENDING],
    ["Contacto", site.contact.phone ?? site.contact.email ?? PENDING],
  ];
  return (
    <section className="container-page pt-10">
      <div className="grid gap-10 border-t border-ink pt-12 lg:grid-cols-12 lg:gap-8">
        {photo && (
          <figure className="lg:col-span-5">
            <div className="relative overflow-hidden bg-ink" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
              <StorePhotoImage photo={photo} sizes="(min-width: 64rem) 36vw, 100vw" />
            </div>
            <figcaption className="mt-2 text-[0.8125rem] text-muted">{photo.caption}</figcaption>
          </figure>
        )}
        <div className="lg:col-span-6 lg:col-start-7">
          <h2 className="font-display text-h1 font-bold">{block.title}</h2>
          <p className="mt-4 max-w-[40ch] text-[1.0625rem] leading-relaxed text-muted">
            Una tienda de instrumentos en {site.location.city}.
          </p>
          <dl className="mt-8 border-t border-ink">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-line py-3.5 text-[0.9375rem]">
                <dt className="text-muted">{k}</dt>
                <dd className={v === PENDING ? "text-muted italic" : "font-medium"}>{v}</dd>
              </div>
            ))}
          </dl>
          <Link href="/local" className={`${TEXT_LINK} mt-6 text-[0.9375rem]`}>
            Información del local
            <ArrowRight aria-hidden className={ARROW} strokeWidth={1.8} />
          </Link>
        </div>
      </div>
    </section>
  );
}
