/**
 * Real photographs of the store (RFC-005.1).
 *
 * Source: the store's Instagram, provided by the client for this demo on
 * 2026-12-03 (WhatsApp re-compression, so resolution is low: 385–685 px).
 * Files were only cropped and re-encoded without metadata; never upscaled.
 * Layouts frame them at a size close to their native width.
 *
 * None of them is a product shot: they are used for editorial and store
 * surfaces only, never as the image of a catalogue SKU.
 */
export interface StorePhoto {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Short mono caption, shown after "Fig. nn —". */
  caption: string;
  /** CSS object-position used when the frame crops the photo. */
  position?: string;
  /** Original file name, for the asset manifest. */
  original: string;
}

export const storePhotos = {
  salon: {
    id: "local-salon",
    src: "/images/local/salon.jpg",
    width: 685,
    height: 617,
    alt: "Interior del local: batería Mapex, piano de cola, pared de guitarras y bajos eléctricos y amplificadores sobre el piso de damero.",
    caption: "El salón del local",
    position: "50% 55%",
    original: "WhatsApp Image 2026-12-03 at 12.27.51 PM.jpeg (recorte superior para quitar un rótulo «Me gusta»)",
  },
  strat: {
    id: "local-strat",
    src: "/images/local/strat.jpg",
    width: 552,
    height: 615,
    alt: "Guitarra eléctrica sunburst de mástil claro junto a amplificadores Fender y un sillón celeste, en el salón del local.",
    caption: "Amplificadores en el salón",
    position: "50% 40%",
    original: "WhatsApp Image 2026-12-03 at 12.24.21 PM.jpeg",
  },
  semisolida: {
    id: "local-semisolida",
    src: "/images/local/semisolida.jpg",
    width: 558,
    height: 668,
    alt: "Guitarra semisólida verde con su estuche abierto, delante de amplificadores Fender, en el salón del local.",
    caption: "Semisólida y amplificadores",
    original: "WhatsApp Image 2026-12-03 at 12.24.00 PM.jpeg (recorte de 6 px de borde blanco)",
  },
  coleccion: {
    id: "local-coleccion",
    src: "/images/local/coleccion.jpg",
    width: 514,
    height: 638,
    alt: "Guitarras y bajos eléctricos colgados bajo vigas de madera, entre exhibidores, sobre piso de damero.",
    caption: "Pared de eléctricas",
    original: "WhatsApp Image 2026-12-03 at 12.27.05 PM.jpeg",
  },
  fachada: {
    id: "local-fachada",
    src: "/images/local/fachada.jpg",
    width: 385,
    height: 330,
    alt: "Cartel nocturno en forma de lira con la leyenda «Establecimiento Musical Panelli», sobre la vereda.",
    caption: "El cartel de la vereda",
    original: "WhatsApp Image 2026-12-03 at 12.26.38 PM.jpeg (recorte al cartel, sin los comercios vecinos)",
  },
} as const satisfies Record<string, StorePhoto>;

export type StorePhotoKey = keyof typeof storePhotos;

/** Provided but not used, with the reason. Kept for the asset manifest. */
export const rejectedPhotos: readonly { original: string; reason: string }[] = [
  {
    original: "WhatsApp Image 2026-12-03 at 12.27.30 PM.jpeg",
    reason:
      "Retrato de tres personas identificables. No hay constancia de quiénes son ni de su consentimiento para usar su imagen en un sitio comercial.",
  },
];
