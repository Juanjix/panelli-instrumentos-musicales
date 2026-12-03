import Link from "next/link";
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
    <article className="group relative flex h-full flex-col">
      {image && (
        <ProductImage
          asset={image}
          sizes={sizes}
          priority={priority}
          decorative
          className="transition-colors duration-300 ease-taller group-hover:bg-ivory-deep"
        />
      )}
      <div className="mt-3 flex flex-1 flex-col border-t border-ink pt-3">
        <p className="label text-stone">{brand?.name}</p>
        <H className="mt-1.5 font-serif text-[1.1875rem] leading-tight tracking-[-0.005em] sm:text-[1.3125rem]">
          <Link
            href={`/productos/${product.slug}`}
            className="outline-none after:absolute after:inset-0 focus-visible:underline focus-visible:decoration-copper focus-visible:underline-offset-4"
          >
            {product.model}
          </Link>
        </H>
        <p className="mt-1 min-h-[1.125rem] text-[0.75rem] text-stone">
          {product.variants && product.variants.length > 1 ? `${product.variants.length} acabados` : ""}
        </p>
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-3">
          <Price value={product.price} className="text-[0.9375rem]" />
          <StockIndicator stock={stock} />
        </div>
      </div>
    </article>
  );
}
