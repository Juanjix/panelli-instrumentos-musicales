import type { Metadata, Viewport } from "next";
import { site } from "@/config/site";
import { reviewLogo } from "@/config/review-assets";
import { hankenGrotesk, interDisplay } from "./fonts";
import { MotionScript } from "@/components/motion/motion-script";
import { CartHydrator } from "@/components/commerce/cart-hydrator";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${site.name} · ${site.descriptor} en ${site.location.city}`, template: `%s · ${site.name}` },
  description: `${site.descriptor} en ${site.location.city}. Demo comercial con precios y stock ilustrativos.`,
  robots: { index: false, follow: false },
  // The lyre favicon only exists in the private review folder (RFC-006.2);
  // otherwise app/favicon.ico is used.
  ...(reviewLogo("lira", "bordo") ? { icons: { icon: [{ url: reviewLogo("lira", "bordo")!, type: "image/svg+xml" }] } } : {}),
};

export const viewport: Viewport = {
  themeColor: "#F5F3EE",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-AR"
      className={`${interDisplay.variable} ${hankenGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        <MotionScript />
      </head>
      <body className="min-h-dvh">
        {children}
        <CartHydrator />
      </body>
    </html>
  );
}
