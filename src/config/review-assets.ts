import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Private review assets (RFC-006.2).
 *
 * The owner's provisional logo files and the treated store photos are not yet
 * approved for public use, so they live in the gitignored `public/_review/`
 * folder and never enter the repository. When that folder exists locally the
 * storefront uses them; a clean clone (or a deploy from Git) falls back to the
 * text wordmark and the original, crop-only photos.
 *
 * `PANELLI_REVIEW_ASSETS=off` forces the fallback even when the folder exists
 * (used to capture public evidence). Read at build time on the server only.
 */
const root = path.join(process.cwd(), "public", "_review");
const enabled = process.env.PANELLI_REVIEW_ASSETS !== "off";

const has = (rel: string) => enabled && existsSync(path.join(root, rel));

export type LogoTone = "bordo" | "crema" | "negro";

/** Public URL of a review logo, or null when it is not available. */
export function reviewLogo(kind: "horizontal" | "lira", tone: LogoTone): string | null {
  const file = kind === "horizontal" ? `panelli-horizontal-${tone}.svg` : `lira-${tone}.svg`;
  return has(`brand/${file}`) ? `/_review/brand/${file}` : null;
}

type Treated = { src: string; width: number; height: number };

function readTreatment(): Record<string, { width: number; height: number }> {
  if (!has("photos/treatment.json")) return {};
  try {
    return JSON.parse(readFileSync(path.join(root, "photos", "treatment.json"), "utf8"));
  } catch {
    return {};
  }
}
const treatment = readTreatment();

/** Treated version of a store photo (by key), or null to use the original. */
export function reviewPhoto(key: string): Treated | null {
  const t = treatment[key];
  if (!t || !has(`photos/${key}.jpg`)) return null;
  return { src: `/_review/photos/${key}.jpg`, width: t.width, height: t.height };
}
