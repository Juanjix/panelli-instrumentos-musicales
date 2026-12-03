import Image from "next/image";
import type { StorePhoto } from "@/data/store-photos";

/**
 * A store photograph filling its (already sized) parent. The parent owns the
 * box, so the photo never shifts layout; next/image serves AVIF/WebP and
 * never upscales past the source width.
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
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
      style={photo.position ? { objectPosition: photo.position } : undefined}
    />
  );
}
