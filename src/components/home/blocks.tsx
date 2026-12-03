import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { HomeBlock } from "@/data/mock/merchandising";
import type { Brand, Product } from "@/domain/types";
import { PENDING, site } from "@/config/site";
import { getCatalog } from "@/repositories";
import { formatARS, pad2, totalStock } from "@/lib/format";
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
const brandName = (ctx: Ctx, slug: string) =>
  ctx.brands.find((b) => b.slug === slug)?.name ?? "";
const findProduct = (ctx: Ctx, slug: string) =>
  ctx.products.find((p) => p.slug === slug);

/** Shared interaction timing for text links with an arrow. */
const ARROW_LINK =
  "group/link inline-flex items-center gap-2 border-b border-copper pb-0.5 transition-colors duration-200 hover:text-copper-text";
const ARROW =
  "size-4 transition-transform duration-200 ease-taller group-hover/link:translate-x-1";
const BUTTON =
  "group/link inline-flex items-center gap-3 font-medium transition-colors duration-200 ease-taller";

/** Renders one configured homepage block. */
export async function HomeBlockView({
  block,
  ctx,
}: {
  block: HomeBlock;
  index: number;
  ctx: Ctx;
}) {
  switch (block.type) {
    case "hero":
      return <Hero block={block} ctx={ctx} />;
    case "category-index":
      return <CategoryIndex title={block.title} />;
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

function SectionHead({
  kicker,
  title,
  href,
  linkLabel,
}: {
  kicker: string;
  title: string;
  href?: string;
  linkLabel?: React.ReactNode;
}) {
  return (
    <ScrollReveal
      variant="heading"
      className="mb-7 grid gap-y-3 lg:grid-cols-12 lg:gap-x-8"
    >
      <p className="label pt-2 text-stone lg:col-span-2">{kicker}</p>
      <div className="flex items-end justify-between gap-6 lg:col-span-10">
        <h2 className="overflow-hidden pb-1 font-serif text-h2">
          <span data-anim className="block">
            {title}
          </span>
        </h2>
        {href && (
          <Link
            href={href}
            className={`${ARROW_LINK} shrink-0 text-[0.875rem]`}
          >
            {linkLabel ?? "Ver todo"}{" "}
            <ArrowRight aria-hidden className={ARROW} strokeWidth={1.6} />
          </Link>
        )}
      </div>
    </ScrollReveal>
  );
}

/* ------------------------------------------------------------------ */

function Hero({
  block,
  ctx,
}: {
  block: Extract<HomeBlock, { type: "hero" }>;
  ctx: Ctx;
}) {
  const product = findProduct(ctx, block.productSlug);
  const image = product?.images[0];
  const photo = block.photo ? storePhotos[block.photo] : undefined;
  // "Guitarras, amplificadores y" -> ["Guitarras,", "amplificadores y"] + accent line.
  const lines = block.title.split(/(?<=,)\s+/);
  const categoryCount = new Set(ctx.products.map((p) => p.category)).size;
  const facts: [React.ReactNode, string][] = [
    [<EffectiveCount key="n" fallback={ctx.products.length} pad={false} />, "productos"],
    [pad2(categoryCount), "categorías"],
    ["ARS", "precios en pesos"],
  ];
  return (
    <HeroMotion className="relative overflow-hidden border-b border-ink">
      <div className="grid lg:min-h-[min(calc(100svh-9.75rem),54rem)] lg:grid-cols-12">
        <div className="container-taller relative z-10 flex flex-col justify-center py-12 sm:py-16 lg:col-span-6 lg:max-w-none lg:py-16 lg:pr-6 xl:pl-12">
          <div data-hero="text">
            <p
              data-hero="eyebrow"
              data-hero-copy
              data-anim
              className="label text-stone"
            >
              {block.overline}
            </p>
            <h1 className="mt-6 font-serif text-[clamp(2.75rem,1rem+5.6vw,4.5rem)] leading-[0.92] lg:text-[clamp(3.5rem,5.1vw,6rem)] tracking-[-0.035em]">
              {lines.map((l) => (
                <span key={l} className="block overflow-hidden pb-[0.06em]">
                  <span
                    data-hero="line"
                    data-hero-copy
                    data-anim
                    className="block"
                  >
                    {l}
                  </span>
                </span>
              ))}
              <span className="block overflow-hidden pb-[0.12em]">
                <em
                  data-hero="line"
                  data-hero-copy
                  data-anim
                  className="block text-copper-text"
                >
                  {block.titleAccent}
                </em>
              </span>
            </h1>
            <p
              data-hero="lead"
              data-hero-copy
              data-anim
              className="mt-6 max-w-[36ch] text-[1.0625rem] leading-relaxed text-stone sm:text-[1.1875rem]"
            >
              {block.lead}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link
                data-hero="cta"
                data-anim
                href={block.primaryCta.href}
                className={`${BUTTON} min-h-14 bg-ink px-7 text-[1rem] text-paper hover:bg-copper-text`}
              >
                {block.primaryCta.label}
                <ArrowRight aria-hidden className={ARROW} strokeWidth={1.6} />
              </Link>
              <Link
                data-hero="cta"
                data-anim
                href={block.secondaryCta.href}
                className={`${ARROW_LINK} text-[1rem]`}
              >
                {block.secondaryCta.label}
                <ArrowRight aria-hidden className={ARROW} strokeWidth={1.6} />
              </Link>
            </div>
            <dl
              data-hero="facts"
              data-anim
              className="mt-10 grid max-w-md grid-cols-3 border-t border-ink pt-4"
            >
              {facts.map(([v, k]) => (
                <div key={k}>
                  <dt className="sr-only">{k}</dt>
                  <dd>
                    <span className="block font-mono text-[1.125rem] tabular">
                      {v}
                    </span>
                    <span className="label mt-1 block text-stone">{k}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {photo && (
          <figure
            data-hero="media"
            className="relative flex min-h-[30rem] flex-col overflow-hidden bg-ivory sm:min-h-[38rem] lg:col-span-6 lg:min-h-0"
          >
            {/* Same drafting grid and numeral as the illustrated hero. */}
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-y-[10%] inset-x-0"
              data-hero="grid"
            >
              <div className="h-full w-full bg-[linear-gradient(to_right,#d8d4c8_1px,transparent_1px),linear-gradient(to_bottom,#d8d4c8_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] opacity-60" />
            </div>
            <span
              aria-hidden
              data-hero="numeral"
              className="pointer-events-none absolute -top-[0.12em] left-4 font-serif text-[clamp(10rem,22vw,22rem)] leading-none tracking-[-0.06em] text-ivory-deep italic sm:left-8"
            >
              01
            </span>
            {/* The photo sits as a plate, close to its native size (the
                source is ~685 px wide), instead of being stretched full bleed. */}
            <div className="relative flex-1">
              <div className="absolute inset-x-5 top-16 bottom-4 overflow-hidden border border-ink bg-ivory-deep sm:inset-x-8 sm:top-24 lg:inset-x-12 lg:top-20 lg:bottom-5">
                <StorePhotoImage
                  photo={photo}
                  sizes="(min-width: 64rem) 44vw, 100vw"
                  priority
                />
              </div>
            </div>
            <figcaption
              data-hero="caption"
              className="relative mx-5 flex items-baseline justify-between gap-4 border-t border-ink bg-ivory py-3 font-mono text-[0.75rem] text-stone sm:mx-8"
            >
              <Link
                href="/local"
                className="group/link inline-flex items-center gap-1.5 hover:text-ink"
              >
                Fig. 01 — {photo.caption}
                <ArrowUpRight
                  aria-hidden
                  className="size-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                  strokeWidth={1.6}
                />
              </Link>
              <span className="text-ink">{site.location.city}</span>
            </figcaption>
          </figure>
        )}

        {!photo && product && image?.kind === "illustration" && (
          <figure
            data-hero="media"
            className="relative flex min-h-[30rem] flex-col overflow-hidden bg-ivory sm:min-h-[38rem] lg:col-span-6 lg:min-h-0"
          >
            {/* Background: drafting grid and catalogue numeral (decorative). */}
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-y-[10%] inset-x-0"
              data-hero="grid"
            >
              <div className="h-full w-full bg-[linear-gradient(to_right,#d8d4c8_1px,transparent_1px),linear-gradient(to_bottom,#d8d4c8_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] opacity-60" />
            </div>
            <span
              aria-hidden
              data-hero="numeral"
              className="pointer-events-none absolute -top-[0.12em] left-4 font-serif text-[clamp(10rem,22vw,22rem)] leading-none tracking-[-0.06em] text-ivory-deep italic sm:left-8"
            >
              01
            </span>
            <Link
              href={`/productos/${product.slug}`}
              aria-label={`Ver ${brandName(ctx, product.brandSlug)} ${product.model}`}
              className="group/hero relative flex-1"
            >
              <span className="absolute inset-0 flex items-center justify-center">
                <span
                  className="block h-[90%] max-h-[52rem] origin-center rotate-[-24deg] transition-[rotate] duration-500 ease-taller group-hover/hero:rotate-[-21deg] motion-reduce:transition-none"
                  style={{ aspectRatio: "108 / 354" }}
                >
                  <span data-hero="instrument" className="block h-full w-full">
                    <InstrumentArt
                      art={image.art}
                      view="full"
                      fit="tight"
                      palette={image.palette}
                      id={`hero-${image.id}`}
                      label={image.alt}
                      className="h-full w-full"
                    />
                  </span>
                </span>
              </span>
            </Link>
            <span className="label absolute top-4 right-4 border border-rule bg-paper/90 px-1.5 py-1 text-[0.5625rem] text-stone">
              Ilustración temporal
            </span>
            <figcaption
              data-hero="caption"
              className="relative mx-5 flex items-baseline justify-between gap-4 border-t border-ink bg-ivory py-3 font-mono text-[0.75rem] text-stone sm:mx-8"
            >
              <Link
                href={`/productos/${product.slug}`}
                className="group/link inline-flex items-center gap-1.5 hover:text-ink"
              >
                Fig. 01 — {brandName(ctx, product.brandSlug)} {product.model}
                <ArrowUpRight
                  aria-hidden
                  className="size-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                  strokeWidth={1.6}
                />
              </Link>
              <span className="tabular text-ink">
                {formatARS(product.price)}
              </span>
            </figcaption>
          </figure>
        )}
      </div>
    </HeroMotion>
  );
}

async function CategoryIndex({ title }: { title: string }) {
  const categories = (await getCatalog().listCategories()).filter(
    (c) => c.productCount > 0,
  );
  return (
    <section className="container-taller py-14 sm:py-16">
      <div className="grid gap-y-5 lg:grid-cols-12 lg:gap-x-8">
        <h2 className="label pt-2 text-stone lg:col-span-2">{title}</h2>
        <ScrollReveal variant="list" className="lg:col-span-10">
          <ol className="grid border-t border-ink sm:grid-cols-2 sm:gap-x-10">
            {categories.map((c, i) => (
              <li key={c.slug} data-anim className="border-b border-rule">
                <Link
                  href={`/categorias/${c.slug}`}
                  className="group grid min-h-16 grid-cols-[2.5rem_1fr_auto_1.5rem] items-baseline gap-x-2 py-4 outline-none focus-visible:bg-ivory"
                >
                  <span className="font-mono text-[0.6875rem] text-stone transition-colors duration-200 group-hover:text-copper-text group-focus-visible:text-copper-text">
                    {pad2(i + 1)}
                  </span>
                  <span className="font-serif text-[1.625rem] leading-tight tracking-[-0.01em] transition-[color,translate] duration-300 ease-taller group-hover:translate-x-1.5 group-hover:text-copper-text group-focus-visible:translate-x-1.5 group-focus-visible:text-copper-text group-focus-visible:underline group-focus-visible:decoration-1 group-focus-visible:underline-offset-4 sm:text-[1.875rem]">
                    {c.name}
                  </span>
                  <span className="font-mono text-[0.6875rem] text-stone tabular">
                    <EffectiveCount fallback={c.productCount} category={c.slug} />
                    <span className="sr-only"> productos</span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    strokeWidth={1.6}
                    className="size-4 self-center justify-self-end -translate-x-2 text-copper-text opacity-0 transition-[opacity,translate] duration-200 ease-taller group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                  />
                </Link>
              </li>
            ))}
          </ol>
        </ScrollReveal>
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
}) {
  const data = await getCatalog().getCollection(block.collectionSlug);
  if (!data) return null;
  const items = data.products.slice(0, 4);
  const listClassName =
    "no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:ml-[calc((100%+2rem)/6)] lg:grid-cols-4";
  const itemClassName = "w-[68vw] shrink-0 snap-start xs:w-[56vw] sm:w-auto";
  const sizes = "(min-width: 64rem) 18vw, (min-width: 40rem) 45vw, 68vw";
  return (
    <section className="container-taller border-t border-rule py-14 sm:py-16">
      <SectionHead
        kicker={block.kicker}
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

function SplitCampaign({
  block,
  ctx,
}: {
  block: Extract<HomeBlock, { type: "split" }>;
  ctx: Ctx;
}) {
  const product = findProduct(ctx, block.productSlug);
  const image = product?.images[0];
  const photo = block.photo ? storePhotos[block.photo] : undefined;
  const ink = block.tone === "ink";
  return (
    <ScrollReveal
      as="section"
      variant="campaign"
      className={`border-y border-ink ${ink ? "bg-ink text-paper" : "bg-ivory"}`}
    >
      <div className="grid lg:grid-cols-2">
        <div
          data-anim-mask
          className={`relative min-h-[22rem] overflow-hidden sm:min-h-[30rem] lg:min-h-[36rem] ${block.imageSide === "right" ? "lg:order-2" : ""} ${ink ? "bg-[#1f1e1b]" : "bg-ivory-deep"}`}
        >
          {photo && (
            <div data-anim-zoom className="absolute inset-0">
              <div
                className={`absolute inset-5 overflow-hidden border sm:inset-10 lg:inset-12 ${ink ? "border-white/25" : "border-ink"}`}
              >
                <div
                  data-parallax="10"
                  className="absolute -inset-y-[6%] inset-x-0"
                >
                  <StorePhotoImage
                    photo={photo}
                    sizes="(min-width: 64rem) 44vw, 100vw"
                  />
                </div>
              </div>
            </div>
          )}
          {!photo && image?.kind === "illustration" && (
            <div data-anim-zoom className="absolute inset-0">
              <div
                data-parallax="10"
                className="absolute -inset-y-[6%] inset-x-0"
              >
                <InstrumentArt
                  art={image.art}
                  view="full"
                  palette={image.palette}
                  id={`split-${image.id}`}
                  label={image.alt}
                  rotate={block.imageSide === "left" ? -12 : 0}
                  className={`h-full w-full p-8 ${ink ? "[&_*]:stroke-[#EDEAE1]" : ""}`}
                />
              </div>
            </div>
          )}
          {photo ? (
            <span
              className={`absolute bottom-0 left-5 font-mono text-[0.6875rem] leading-[1.25rem] sm:left-10 lg:left-12 lg:leading-[3rem] ${ink ? "text-ivory/70" : "text-stone"}`}
            >
              {photo.caption}
            </span>
          ) : (
            <span
              className={`label absolute bottom-3 left-3 border px-1.5 py-1 text-[0.5625rem] ${ink ? "border-white/20 text-ivory/70" : "border-rule bg-paper/90 text-stone"}`}
            >
              Ilustración temporal
            </span>
          )}
        </div>
        <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16 lg:py-20">
          <p
            data-anim
            className={`label ${ink ? "text-ivory/70" : "text-stone"}`}
          >
            {block.kicker}
          </p>
          <h2 data-anim className="mt-4 font-serif text-h1">
            {block.title}
          </h2>
          <p
            data-anim
            className={`mt-5 max-w-[42ch] text-[1.0625rem] leading-relaxed ${ink ? "text-ivory/80" : "text-stone"}`}
          >
            {block.body}
          </p>
          <div data-anim>
            <Link
              href={block.cta.href}
              className={`${BUTTON} mt-8 min-h-12 px-6 text-[0.9375rem] ${
                ink
                  ? "bg-paper text-ink hover:bg-ivory"
                  : "bg-ink text-paper hover:bg-copper-text"
              }`}
            >
              {block.cta.label}{" "}
              <ArrowRight aria-hidden className={ARROW} strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
}

function Spotlight({
  block,
  ctx,
}: {
  block: Extract<HomeBlock, { type: "spotlight" }>;
  ctx: Ctx;
}) {
  const product = findProduct(ctx, block.productSlug);
  if (!product) return null;
  const known = product.specs.filter((s) => s.value).slice(0, 4);
  return (
    <ScrollReveal
      as="section"
      variant="campaign"
      className="container-taller border-t border-rule py-14 sm:py-16"
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-8">
        <p className="label pt-2 text-stone lg:col-span-2">{block.kicker}</p>
        <div className="lg:col-span-5">
          {product.images[0] && (
            <div data-anim-mask className="overflow-hidden">
              <div data-anim-zoom>
                <ProductImage
                  asset={product.images[0]}
                  sizes="(min-width: 64rem) 40vw, 100vw"
                />
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col lg:col-span-5 lg:pl-6">
          <p data-anim className="label text-stone">
            {brandName(ctx, product.brandSlug)}
          </p>
          <h2 data-anim className="mt-3 font-serif text-h1">
            {product.model}
          </h2>
          <p
            data-anim
            className="mt-5 max-w-[44ch] text-[1.0625rem] leading-relaxed text-stone"
          >
            {product.summary}
          </p>
          <dl data-anim className="mt-8 border-t border-ink">
            {known.map((s) => (
              <div
                key={s.label}
                className="grid grid-cols-[10rem_1fr] gap-4 border-b border-rule py-3 text-[0.9375rem]"
              >
                <dt className="text-stone">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
          <div
            data-anim
            className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2"
          >
            <Price value={product.price} className="text-[1.25rem]" />
            <StockIndicator stock={totalStock(product)} />
          </div>
          <div data-anim>
            <Link
              href={`/productos/${product.slug}`}
              className={`${BUTTON} mt-8 min-h-12 bg-ink px-6 text-[0.9375rem] text-paper hover:bg-copper-text`}
            >
              Ver ficha completa{" "}
              <ArrowRight aria-hidden className={ARROW} strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
}

async function CollectionsIndex({
  block,
}: {
  block: Extract<HomeBlock, { type: "collections-index" }>;
}) {
  const collections = await getCatalog().listCollections();
  return (
    <section className="container-taller border-t border-rule py-14 sm:py-16">
      <SectionHead kicker={block.kicker} title={block.title} />
      <ScrollReveal variant="fade">
        <ul className="grid border-t border-ink sm:grid-cols-2 sm:gap-x-8 lg:ml-[calc((100%+2rem)/6)] lg:grid-cols-3">
          {collections.map((c, i) => (
            <li key={c.slug} data-anim className="border-b border-rule">
              <Link
                href={`/colecciones/${c.slug}`}
                className="group flex min-h-36 flex-col py-6 outline-none focus-visible:bg-ivory"
              >
                <span className="font-mono text-[0.6875rem] text-stone">
                  {pad2(i + 1)} · {c.productCount} productos
                </span>
                <span className="mt-3 flex items-baseline justify-between gap-3 font-serif text-[1.625rem] leading-tight transition-colors duration-200 group-hover:text-copper-text group-focus-visible:text-copper-text">
                  {c.title}
                  <ArrowRight
                    aria-hidden
                    strokeWidth={1.6}
                    className="size-4 shrink-0 -translate-x-2 opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                  />
                </span>
                <span className="mt-2 text-[0.875rem] leading-relaxed text-stone">
                  {c.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </ScrollReveal>
    </section>
  );
}

async function Brands({
  block,
}: {
  block: Extract<HomeBlock, { type: "brands" }>;
}) {
  const brands = await getCatalog().listBrands();
  return (
    <section className="container-taller border-t border-rule py-14 sm:py-16">
      <SectionHead
        kicker={block.kicker}
        title={block.title}
        href="/productos"
        linkLabel="Todo el catálogo"
      />
      <ScrollReveal variant="list">
        <ul className="flex flex-wrap gap-x-8 gap-y-3 border-t border-ink pt-6 lg:ml-[calc((100%+2rem)/6)]">
          {brands.map((b) => (
            <li key={b.slug} data-anim>
              <Link
                href={`/productos?marca=${b.slug}`}
                className="group inline-flex min-h-11 items-baseline gap-2"
              >
                <span className="font-serif text-[1.75rem] leading-none tracking-[-0.01em] transition-colors duration-200 group-hover:text-copper-text group-hover:italic group-focus-visible:text-copper-text sm:text-[2.125rem]">
                  {b.name}
                </span>
                <sup className="font-mono text-[0.625rem] text-stone">
                  {b.productCount}
                </sup>
              </Link>
            </li>
          ))}
        </ul>
      </ScrollReveal>
      <p className="mt-6 text-[0.75rem] text-stone lg:ml-[calc((100%+2rem)/6)]">
        Marcas de demostración. No implican una relación comercial confirmada
        con el local.
      </p>
    </section>
  );
}

function StoreIntro({
  block,
}: {
  block: Extract<HomeBlock, { type: "store" }>;
}) {
  const { title } = block;
  const photo = block.photo ? storePhotos[block.photo] : undefined;
  const rows: [string, string][] = [
    ["Ciudad", `${site.location.city}, ${site.location.province}`],
    ["Dirección", site.location.address ?? PENDING],
    [
      "Horarios",
      site.hours
        ? site.hours.map((h) => `${h.days} ${h.time}`).join(" · ")
        : PENDING,
    ],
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
          <Link
            href="/local"
            className="mt-7 inline-flex items-center gap-2 border-b border-copper pb-0.5 text-[0.9375rem]"
          >
            Información del local{" "}
            <ArrowRight aria-hidden className="size-4" strokeWidth={1.6} />
          </Link>
          {photo && (
            <figure className="mt-10 max-w-[24rem]">
              <div
                className="relative overflow-hidden border border-ink bg-ink"
                style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
              >
                <StorePhotoImage photo={photo} sizes="24rem" />
              </div>
              <figcaption className="mt-2 font-mono text-[0.75rem] text-stone">
                {photo.caption}
              </figcaption>
            </figure>
          )}
        </div>
        <dl className="border-t border-ink lg:col-span-6 lg:col-start-7">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-[#CFCABB] py-3.5 text-[0.9375rem]"
            >
              <dt className="label pt-1 text-stone">{k}</dt>
              <dd className={v === PENDING ? "text-stone italic" : ""}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
