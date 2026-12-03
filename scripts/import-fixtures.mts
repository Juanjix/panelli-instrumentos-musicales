/**
 * Generates the downloadable import fixtures in public/demo/importacion/.
 * Every new product uses the fictional brand "Marca Demo" and SKUs that start
 * with DEMO-. Rows that update existing SKUs only touch price and stock.
 * Run: node scripts/import-fixtures.mts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import writeXlsxFile from "write-excel-file/node";

const OUT = "public/demo/importacion";
const HEADER = [
  "sku",
  "nombre",
  "marca",
  "categoria",
  "subcategoria",
  "modelo",
  "precio",
  "stock",
  "descripcion",
  "publicado",
  "destacado",
  "novedad",
] as const;
type Row = Partial<Record<(typeof HEADER)[number], string | number>>;

const csvCell = (v: string | number | undefined) => {
  const s = v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows: Row[]) => [HEADER.join(","), ...rows.map((r) => HEADER.map((h) => csvCell(r[h])).join(","))].join("\n") + "\n";

const NOTE = "Producto ficticio de demostración.";
const valid: Row[] = [
  // New products.
  { sku: "DEMO-GT-101", nombre: "Marca Demo Estudio 101", marca: "Marca Demo", categoria: "Guitarras", subcategoria: "Guitarras eléctricas", modelo: "Estudio 101", precio: 845000, stock: 4, descripcion: NOTE, publicado: "si", novedad: "si" },
  { sku: "DEMO-BJ-201", nombre: "Marca Demo Grave 4", marca: "marca-demo", categoria: "bajos", subcategoria: "electricos", modelo: "Grave 4", precio: 790000, stock: 2, descripcion: NOTE, publicado: "si" },
  { sku: "DEMO-PD-301", nombre: "Marca Demo Eco Corto", marca: "Marca Demo", categoria: "Pedales y efectos", subcategoria: "Delay", modelo: "Eco Corto", precio: 98000, stock: 10, descripcion: NOTE },
  { sku: "DEMO-AC-401", nombre: "Marca Demo Cuerdas 010 para eléctrica", marca: "Marca Demo", categoria: "accesorios", subcategoria: "cuerdas", modelo: "Cuerdas 010", precio: 6500, stock: 0, publicado: "no" },
  // Updates to existing SKUs: price and stock only.
  { sku: "PNL-0003", precio: 1249000, stock: 6 },
  { sku: "PNL-0005", stock: 3 },
  { sku: "PNL-0001-01", precio: 2350000, stock: 2 },
  // Unchanged: same values as the seed.
  { sku: "PNL-0006", precio: 230000, stock: 14 },
];

const invalid: Row[] = [
  { sku: "DEMO-X-1", nombre: "Marca Demo Duplicada A", marca: "Marca Demo", categoria: "Guitarras", subcategoria: "Guitarras eléctricas", modelo: "Dup A", precio: 500000, stock: 1 },
  { sku: "DEMO-X-1", nombre: "Marca Demo Duplicada B", marca: "Marca Demo", categoria: "Guitarras", subcategoria: "Guitarras eléctricas", modelo: "Dup B", precio: 510000, stock: 1 },
  { sku: "DEMO-X-2", nombre: "Marca Demo Precio con decimales", marca: "Marca Demo", categoria: "Guitarras", subcategoria: "Guitarras clásicas", modelo: "Decimal", precio: "12.500,50", stock: 3 },
  { sku: "DEMO-X-3", nombre: "Marca Demo Precio no numérico", marca: "Marca Demo", categoria: "Teclados", subcategoria: "Pianos digitales", modelo: "Texto", precio: "abc", stock: 2 },
  { sku: "PNL-0008", precio: 2290000, stock: -2 },
  { sku: "DEMO-X-4", nombre: "Marca Inexistente Uno", marca: "Marca Inexistente", categoria: "Audio", subcategoria: "Micrófonos", modelo: "Uno", precio: 120000, stock: 5 },
  { sku: "DEMO-X-5", nombre: "Marca Demo Sin precio", marca: "Marca Demo", categoria: "Audio", subcategoria: "interfaces", modelo: "Sin precio", stock: 5 },
  { sku: "DEMO-X-6", nombre: "Marca Demo Subcategoría ajena", marca: "Marca Demo", categoria: "Bajos", subcategoria: "Delay", modelo: "Ajena", precio: 300000, stock: 1 },
  { sku: "PNL-0010", precio: 905000, stock: 4 },
];

const CATS: [string, string][] = [
  ["guitarras", "electricas"],
  ["guitarras", "acusticas"],
  ["bajos", "electricos"],
  ["amplificacion", "guitarra"],
  ["pedales", "delay"],
  ["teclados", "teclados-portatiles"],
  ["audio", "microfonos"],
  ["accesorios", "cuerdas"],
];
const large: Row[] = Array.from({ length: 3000 }, (_, i) => {
  const n = String(i + 1).padStart(4, "0");
  const [categoria, subcategoria] = CATS[i % CATS.length]!;
  return {
    sku: `DEMO-L-${n}`,
    nombre: `Marca Demo Serie L ${n}`,
    marca: "marca-demo",
    categoria,
    subcategoria,
    modelo: `Serie L ${n}`,
    precio: 10000 + ((i * 7919) % 2000) * 500,
    stock: i % 9,
    descripcion: NOTE,
    publicado: "si",
    novedad: "no",
  };
});

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/plantilla-importacion.csv`, HEADER.join(",") + "\n");
writeFileSync(`${OUT}/ejemplo-valido.csv`, toCsv(valid));
writeFileSync(`${OUT}/ejemplo-invalido.csv`, toCsv(invalid));
writeFileSync(`${OUT}/catalogo-3000.csv`, toCsv(large));

const sheet = (rows: Row[]) => [
  HEADER.map((h) => ({ value: h, fontWeight: "bold" as const })),
  ...rows.map((r) => HEADER.map((h) => (r[h] === undefined ? null : { value: r[h] }))),
];
await writeXlsxFile(sheet(valid)).toFile(`${OUT}/ejemplo-valido.xlsx`);
await writeXlsxFile(sheet(large)).toFile(`${OUT}/catalogo-3000.xlsx`);
console.log(`Fixtures written to ${OUT}`);
