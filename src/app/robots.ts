import type { MetadataRoute } from "next";

/**
 * Commercial demo: ask crawlers not to index anything. This is a request to
 * well-behaved crawlers, not access control; the admin stays public.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
