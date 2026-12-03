import Image from "next/image";
import { reviewLogo, type LogoTone } from "@/config/review-assets";

/**
 * PANELLI logo. Uses the owner's provisional SVG (lyre + wordmark) when the
 * private review assets are present; otherwise a typeset wordmark in Inter
 * Display with a small floor-tile mark. No lyre outline is committed to the
 * repository until its public use is approved (RFC-006.2).
 *
 * Decorative: the surrounding link or heading carries the accessible name.
 * Sizes keep the lyre legible: the horizontal logo is never set below 28 px
 * high (lyre ≈ 17 px), the standalone lyre never below 24 px.
 */
const TONE: Record<LogoTone, string> = { bordo: "text-brand", crema: "text-tile", negro: "text-ink" };

const SIZE = {
  sm: { img: "h-7", text: "text-[1.25rem]", lyre: "size-7" },
  md: { img: "h-9 lg:h-10", text: "text-[1.5rem] lg:text-[1.75rem]", lyre: "size-9" },
  lg: { img: "h-14 sm:h-16", text: "text-[2.25rem] sm:text-[2.75rem]", lyre: "size-16" },
} as const;

export function BrandLogo({
  kind = "horizontal",
  tone = "bordo",
  size = "md",
  className = "",
}: {
  kind?: "horizontal" | "lira";
  tone?: LogoTone;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const s = SIZE[size];
  const src = reviewLogo(kind, tone);
  if (src) {
    const [w, h] = kind === "horizontal" ? [600, 185] : [446, 536];
    return (
      <Image
        src={src}
        alt=""
        width={w}
        height={h}
        unoptimized
        className={`block w-auto ${kind === "horizontal" ? s.img : s.lyre.replace("size-", "h-")} ${className}`}
      />
    );
  }
  if (kind === "lira") {
    return <span aria-hidden className={`checker block [--tile:25%] ${s.lyre} ${className}`} />;
  }
  return (
    <span aria-hidden className={`inline-flex items-center gap-[0.3em] ${TONE[tone]} ${s.text} ${className}`}>
      <span className="checker block size-[0.72em] [--tile:0.18em]" />
      <span className="font-display leading-none font-bold tracking-[-0.01em]">PANELLI</span>
    </span>
  );
}
