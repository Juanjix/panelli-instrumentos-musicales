import { NotFoundContent } from "@/components/layout/not-found-content";
import { StorefrontShell } from "@/components/layout/storefront-shell";

/** Unmatched URLs render outside the route groups, so they bring the storefront chrome. */
export default function NotFound() {
  return (
    <StorefrontShell>
      <NotFoundContent />
    </StorefrontShell>
  );
}
