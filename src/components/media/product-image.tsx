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
 * as inline SVG. Both sit in a fixed 4:5 tile frame, so swapping one for
 * the other causes no layout shift.
 */
export function ProductImage({ asset, sizes, priority, className = "", tag = true, decorative, mediaClassName = "" }: Props) {
  return (
    <div className={`relative aspect-[4/5] overflow-hidden bg-tile ${className}`}>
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
            <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-surface/85 px-2 py-0.5 text-[0.6875rem] whitespace-nowrap text-muted">
              Ilustración
              <span className="sr-only"> temporal</span>
            </span>
          )}
        </>
      )}
    </div>
  );
}
