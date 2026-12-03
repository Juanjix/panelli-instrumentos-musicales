import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { BrandLogo } from "@/components/brand/brand-logo";

export const metadata: Metadata = {
  title: { default: "Administración de demostración", template: "%s · Admin de demostración" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell brand={<BrandLogo tone="crema" size="sm" />}>{children}</AdminShell>;
}
