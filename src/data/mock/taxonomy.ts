import type { Brand, Category } from "@/domain/types";

export const categories = [
  {
    slug: "guitarras",
    name: "Guitarras",
    shortName: "Guitarras",
    description: "Eléctricas, acústicas y clásicas.",
    subcategories: [
      { slug: "electricas", name: "Guitarras eléctricas" },
      { slug: "acusticas", name: "Acústicas y electroacústicas" },
      { slug: "clasicas", name: "Guitarras clásicas" },
    ],
  },
  {
    slug: "bajos",
    name: "Bajos",
    shortName: "Bajos",
    description: "Bajos eléctricos de cuatro cuerdas.",
    subcategories: [{ slug: "electricos", name: "Bajos eléctricos" }],
  },
  {
    slug: "amplificacion",
    name: "Amplificación",
    shortName: "Amplificación",
    description: "Amplificadores combo para guitarra y bajo.",
    subcategories: [
      { slug: "guitarra", name: "Amplificadores de guitarra" },
      { slug: "bajo", name: "Amplificadores de bajo" },
    ],
  },
  {
    slug: "pedales",
    name: "Pedales y efectos",
    shortName: "Pedales",
    description: "Distorsión, overdrive, delay y multiefectos.",
    subcategories: [
      { slug: "distorsion-overdrive", name: "Distorsión y overdrive" },
      { slug: "delay", name: "Delay" },
      { slug: "multiefectos", name: "Multiefectos" },
    ],
  },
  {
    slug: "bateria-percusion",
    name: "Baterías y percusión",
    shortName: "Batería",
    description: "Platillos y baterías electrónicas.",
    subcategories: [
      { slug: "platillos", name: "Platillos" },
      { slug: "electronicas", name: "Baterías electrónicas" },
    ],
  },
  {
    slug: "teclados",
    name: "Teclados",
    shortName: "Teclados",
    description: "Pianos digitales y teclados.",
    subcategories: [
      { slug: "pianos-digitales", name: "Pianos digitales" },
      { slug: "teclados-portatiles", name: "Teclados portátiles" },
    ],
  },
  {
    slug: "audio",
    name: "Audio y grabación",
    shortName: "Audio",
    description: "Micrófonos e interfaces de audio.",
    subcategories: [
      { slug: "microfonos", name: "Micrófonos" },
      { slug: "interfaces", name: "Interfaces de audio" },
    ],
  },
  {
    slug: "accesorios",
    name: "Accesorios",
    shortName: "Accesorios",
    description: "Cuerdas, palillos y repuestos de uso diario.",
    subcategories: [
      { slug: "cuerdas", name: "Cuerdas" },
      { slug: "palillos", name: "Palillos" },
    ],
  },
] as const satisfies readonly Category[];

/** Demonstration brands. Not confirmed commercial relationships. */
export const brands = [
  { slug: "fender", name: "Fender" },
  { slug: "squier", name: "Squier" },
  { slug: "gibson", name: "Gibson" },
  { slug: "epiphone", name: "Epiphone" },
  { slug: "yamaha", name: "Yamaha" },
  { slug: "ibanez", name: "Ibanez" },
  { slug: "boss", name: "Boss" },
  { slug: "marshall", name: "Marshall" },
  { slug: "vox", name: "Vox" },
  { slug: "shure", name: "Shure" },
  { slug: "focusrite", name: "Focusrite" },
  { slug: "zildjian", name: "Zildjian" },
  { slug: "daddario", name: "D'Addario" },
  { slug: "vic-firth", name: "Vic Firth" },
  // Fictional brand for spreadsheet-import demos (RFC-004). Hidden while it has no products.
  { slug: "marca-demo", name: "Marca Demo" },
] as const satisfies readonly Brand[];
