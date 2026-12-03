import Image from "next/image";
import type { ImageAsset } from "@/domain/types";
import { InstrumentArt } from "./instrument-art";

interface Props {
  asset: ImageAsset;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Shows the "Ilustración temporal" tag on non-photo assets. */
  tag?: boolean;
  decorative?: boolean;
  /** Class for the image itself (e.g. hover scale); the frame never changes size. */
  mediaClassName?: string;
}

/**
 * Renders a product image from the asset manifest. Photos go through
 * next/image (responsive sizes, AVIF/WebP); temporary illustrations render
 * as inline SVG. Both sit in a fixed 4:5 ivory frame, so swapping one for
 * the other causes no layout shift.
 */
export function ProductImage({ asset, sizes, priority, className = "", tag = true, decorative, mediaClassName = "" }: Props) {
  return (
    <div className={`relative aspect-[4/5] overflow-hidden bg-ivory ${className}`}>
      {asset.kind === "photo" ? (
        <Image
          src={asset.src}
          alt={decorative ? "" : asset.alt}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-contain ${mediaClassName}`}
        />
      ) : (
        <>
          <InstrumentArt
            art={asset.art}
            view={asset.view}
            palette={asset.palette}
            id={asset.id}
            label={asset.alt}
            decorative={decorative}
            className={`absolute inset-0 h-full w-full p-[7%] ${mediaClassName}`}
          />
          {tag && (
            <span className="label pointer-events-none absolute bottom-1.5 left-1.5 border border-rule bg-paper/90 px-1 py-0.5 text-[0.5rem] tracking-[0.04em] whitespace-nowrap text-stone sm:bottom-2 sm:left-2 sm:px-1.5 sm:py-1 sm:text-[0.5625rem]">
              Ilustración temporal
            </span>
          )}
        </>
      )}
    </div>
  );
}
