import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Brand, Product } from "@/domain/types";
import { totalStock } from "@/lib/format";
import { ProductImage } from "@/components/media/product-image";
import { Price } from "@/components/ui/price";
import { StockIndicator } from "@/components/ui/stock";

interface Props {
  product: Product;
  brand?: Pick<Brand, "name">;
  sizes?: string;
  priority?: boolean;
  headingLevel?: "h2" | "h3";
}

/** Uniform catalogue card: same ratio and hierarchy everywhere. */
export function ProductCard({
  product,
  brand,
  sizes = "(min-width: 80rem) 22vw, (min-width: 48rem) 30vw, 48vw",
  priority,
  headingLevel: H = "h3",
}: Props) {
  const image = product.images[0];
  const stock = totalStock(product);
  return (
    <article className="group relative flex h-full flex-col outline-offset-4 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus">
      {image && (
        <ProductImage
          asset={image}
          sizes={sizes}
          priority={priority}
          decorative
          className="transition-colors duration-[400ms] ease-taller group-hover:bg-tile-deep"
          mediaClassName="transition-transform duration-[450ms] ease-taller group-hover:scale-[1.045] motion-reduce:group-hover:scale-100"
        />
      )}
      <div className="relative flex flex-1 flex-col pt-3">
        <span
          aria-hidden
          className="absolute top-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-red transition-transform duration-[400ms] ease-taller group-hover:scale-x-100 group-has-[a:focus-visible]:scale-x-100"
        />
        <p className="text-[0.8125rem] font-medium text-muted">{brand?.name}</p>
        <H className="mt-0.5 flex items-start justify-between gap-2 font-display text-[1.125rem] leading-tight font-semibold tracking-[-0.015em] sm:text-[1.25rem]">
          <Link
            href={`/productos/${product.slug}`}
            className="transition-colors duration-200 outline-none group-hover:text-brand after:absolute after:inset-0 focus-visible:text-brand"
          >
            {product.model}
          </Link>
          <ArrowRight
            aria-hidden
            strokeWidth={1.6}
            className="mt-1 size-4 shrink-0 -translate-x-1.5 text-brand opacity-0 transition-[opacity,translate] duration-200 ease-taller group-hover:translate-x-0 group-hover:opacity-100 group-has-[a:focus-visible]:translate-x-0 group-has-[a:focus-visible]:opacity-100"
          />
        </H>
        <p className="mt-1 min-h-[1.125rem] text-[0.75rem] text-muted">
          {product.variants && product.variants.length > 1 ? `${product.variants.length} acabados` : ""}
        </p>
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-3">
          <Price value={product.price} className="text-[1.0625rem]" />
          <StockIndicator stock={stock} />
        </div>
      </div>
    </article>
  );
}
