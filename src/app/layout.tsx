import type { Metadata, Viewport } from "next";
import { site } from "@/config/site";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { newsreader, plexMono, plexSans } from "./fonts";
import { MotionScript } from "@/components/motion/motion-script";
import { CartHydrator } from "@/components/commerce/cart-hydrator";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${site.name} · ${site.descriptor} en ${site.location.city}`, template: `%s · ${site.name}` },
  description: `${site.descriptor} en ${site.location.city}. Demo comercial con precios y stock ilustrativos.`,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#FAFAF7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-AR"
      className={`${newsreader.variable} ${plexSans.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <MotionScript />
      </head>
      <body className="min-h-dvh">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido">{children}</main>
        <SiteFooter />
        <CartHydrator />
      </body>
    </html>
  );
}
