/**
 * Single source of business-specific information.
 *
 * PANELLI is a provisional name. Every value set to `null` is pending
 * confirmation with the store and is either hidden or shown as
 * "a confirmar" in the interface. Do not fill these with invented data.
 */

export interface SiteConfig {
  name: string;
  /** Wordmark text until the store provides its official logo. */
  wordmark: string;
  descriptor: string;
  locale: "es-AR";
  currency: "ARS";
  location: {
    city: string;
    province: string;
    country: string;
    address: string | null;
    mapsUrl: string | null;
  };
  contact: {
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
  };
  social: {
    instagram: string | null;
    facebook: string | null;
    youtube: string | null;
  };
  hours: readonly { days: string; time: string }[] | null;
  shipping: {
    summary: string | null;
    pickupInStore: boolean | null;
  };
  brandAssets: {
    logo: { src: string; width: number; height: number } | null;
    favicon: string | null;
  };
  demo: {
    notice: string;
    noticeShort: string;
    legal: string;
  };
}

export const site: SiteConfig = {
  name: "PANELLI",
  wordmark: "PANELLI",
  descriptor: "Instrumentos y audio",
  locale: "es-AR",
  currency: "ARS",
  location: {
    city: "Bahía Blanca",
    province: "Buenos Aires",
    country: "Argentina",
    address: null,
    mapsUrl: null,
  },
  contact: { phone: null, whatsapp: null, email: null },
  social: { instagram: null, facebook: null, youtube: null },
  hours: null,
  shipping: { summary: null, pickupInStore: null },
  brandAssets: { logo: null, favicon: null },
  demo: {
    notice:
      "Demo comercial. Precios y stock ilustrativos: no representan el catálogo real del local y no se procesan compras.",
    noticeShort: "Demo · precios y stock ilustrativos",
    legal:
      "Las marcas y modelos mencionados pertenecen a sus titulares y se usan solo como ejemplo. Su inclusión no implica una relación comercial confirmada.",
  },
};

export const PENDING = "A confirmar";
