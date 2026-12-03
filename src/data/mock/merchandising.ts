import type { CategorySlug, Collection } from "../../domain/types.ts";
import type { StorePhotoKey } from "../store-photos.ts";

/**
 * Commercial collections. Membership is defined by rules over the product
 * data, never inside presentation components, so an admin panel can later
 * create and edit these records.
 */
export const collections = [
  {
    slug: "recien-llegados",
    title: "Recién llegados",
    description: "Los últimos ingresos al catálogo de la demo.",
    rule: { type: "flag", flag: "newArrival" },
  },
  {
    slug: "seleccion-destacada",
    title: "Selección destacada",
    description: "Instrumentos y equipos marcados como destacados en el catálogo.",
    rule: { type: "flag", flag: "featured" },
  },
  {
    slug: "tu-primera-guitarra",
    title: "Tu primera guitarra",
    description: "Guitarras eléctricas, acústicas y clásicas accesibles para arrancar.",
    rule: { type: "manual", productIds: ["pnl-0006", "pnl-0005", "pnl-0003", "pnl-0004"] },
  },
  {
    slug: "para-tocar-en-vivo",
    title: "Para tocar en vivo",
    description: "Amplificación, pedales y micrófono para salir a tocar.",
    rule: {
      type: "manual",
      productIds: ["pnl-0011", "pnl-0012", "pnl-0016", "pnl-0017", "pnl-0023", "pnl-0014"],
    },
  },
  {
    slug: "home-studio",
    title: "Home studio",
    description: "Lo necesario para grabar en casa.",
    rule: { type: "manual", productIds: ["pnl-0024", "pnl-0023", "pnl-0021", "pnl-0020"] },
  },
  {
    slug: "instrumentos-premium",
    title: "Instrumentos premium",
    description: "Instrumentos de gama alta del catálogo.",
    rule: { type: "priceAtLeast", min: 2000000 },
  },
  {
    slug: "esenciales",
    title: "Esenciales para músicos",
    description: "Cuerdas, palillos y lo que siempre hace falta tener a mano.",
    rule: { type: "categories", categories: ["accesorios"] },
  },
] as const satisfies readonly Collection[];

/** Minimum products a collection needs to be shown in the storefront. */
export const COLLECTION_MIN_PRODUCTS = 2;

/**
 * Homepage layout as data. Each block maps to a reusable campaign component.
 * Reordering or swapping blocks does not require touching components.
 */
export type HomeBlock =
  | {
      type: "hero";
      overline: string;
      title: string;
      titleAccent: string;
      lead: string;
      primaryCta: { label: string; href: string };
      secondaryCta: { label: string; href: string };
      productSlug: string;
      /** Store photo shown instead of the product illustration (RFC-005.1). */
      photo?: StorePhotoKey;
    }
  | { type: "category-index"; title: string }
  | { type: "collection-rail"; collectionSlug: string; title: string; kicker: string }
  | {
      type: "split";
      kicker: string;
      title: string;
      body: string;
      cta: { label: string; href: string };
      productSlug: string;
      tone: "ivory" | "ink";
      imageSide: "left" | "right";
      /** Store photo shown instead of the product illustration (RFC-005.1). */
      photo?: StorePhotoKey;
    }
  | { type: "spotlight"; kicker: string; productSlug: string }
  | { type: "collections-index"; title: string; kicker: string }
  | { type: "brands"; title: string; kicker: string }
  | { type: "store"; title: string; photo?: StorePhotoKey };

export const homeBlocks: readonly HomeBlock[] = [
  {
    type: "hero",
    overline: "Instrumentos y audio · Bahía Blanca",
    title: "Guitarras, amplificadores y",
    titleAccent: "todo lo que suena.",
    lead: "Instrumentos, amplificación, audio y accesorios, con precio y disponibilidad a la vista.",
    primaryCta: { label: "Ver guitarras", href: "/categorias/guitarras" },
    secondaryCta: { label: "Todo el catálogo", href: "/productos" },
    productSlug: "fender-player-ii-stratocaster",
    photo: "salon",
  },
  { type: "category-index", title: "Categorías" },
  { type: "collection-rail", collectionSlug: "recien-llegados", title: "Recién llegados", kicker: "Ingresos" },
  {
    type: "split",
    kicker: "Colección",
    title: "Tu primera guitarra",
    body: "Una clásica para estudiar, una acústica para acompañar o una eléctrica para enchufar. Cuatro puntos de partida, ordenados por precio.",
    cta: { label: "Ver la colección", href: "/colecciones/tu-primera-guitarra" },
    productSlug: "yamaha-fg800",
    tone: "ivory",
    imageSide: "left",
  },
  { type: "collection-rail", collectionSlug: "seleccion-destacada", title: "Instrumentos destacados", kicker: "Selección" },
  { type: "spotlight", kicker: "En foco", productSlug: "gibson-j-45-standard" },
  {
    type: "split",
    kicker: "Colección",
    title: "Para tocar en vivo",
    body: "Amplificadores, pedales y micrófono: el equipo que viaja al ensayo y al escenario.",
    cta: { label: "Ver la colección", href: "/colecciones/para-tocar-en-vivo" },
    productSlug: "fender-blues-junior-iv",
    tone: "ink",
    imageSide: "right",
    photo: "strat",
  },
  { type: "collections-index", title: "Colecciones", kicker: "Explorar" },
  { type: "brands", title: "Marcas", kicker: "Explorar" },
  { type: "store", title: "El local", photo: "fachada" },
];

/** Featured links shown inside each mega-menu panel. */
export const menuCollections: Record<CategorySlug, readonly string[]> = {
  guitarras: ["tu-primera-guitarra", "instrumentos-premium"],
  bajos: ["recien-llegados"],
  amplificacion: ["para-tocar-en-vivo"],
  pedales: ["para-tocar-en-vivo"],
  "bateria-percusion": ["home-studio"],
  teclados: ["home-studio"],
  audio: ["home-studio", "para-tocar-en-vivo"],
  accesorios: ["esenciales"],
};
