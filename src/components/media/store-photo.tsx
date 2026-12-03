import Image from "next/image";
import type { StorePhoto } from "@/data/store-photos";
import { reviewPhoto } from "@/config/review-assets";

/**
 * A store photograph filling its (already sized) parent. The parent owns the
 * box, so the photo never shifts layout; next/image serves AVIF/WebP and
 * never upscales past the source width.
 *
 * When the private review folder holds a treated version (RFC-006.2:
 * controlled, non-destructive grading), that file is served instead; the
 * original is never modified and stays the public fallback.
 */
export function StorePhotoImage({
  photo,
  sizes,
  priority,
  className = "",
}: {
  photo: StorePhoto;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const treated = reviewPhoto(photo.id.replace(/^local-/, ""));
  return (
    <Image
      src={treated?.src ?? photo.src}
      alt={photo.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
      style={photo.position ? { objectPosition: photo.position } : undefined}
    />
  );
}
