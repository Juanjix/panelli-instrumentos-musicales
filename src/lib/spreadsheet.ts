/**
 * Local spreadsheet reading for the admin import. Files never leave the
 * browser. The format is decided by content (magic bytes), not by the
 * file extension. Formulas are not evaluated: XLSX cells yield the value the
 * spreadsheet application stored, and macros are never read.
 */
import Papa from "papaparse";
import { readSheet } from "read-excel-file/browser";
import { IMPORT_LIMITS, type Cell } from "@/domain/import";

export type ReadResult =
  | { ok: true; format: "csv" | "xlsx"; table: Cell[][] }
  | { ok: false; error: string };

const isZip = (b: Uint8Array) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
const isOle = (b: Uint8Array) => b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;

export function parseCsvText(text: string): ReadResult {
  if (text.includes("\u0000")) return { ok: false, error: "El archivo no parece un CSV de texto." };
  const result = Papa.parse<string[]>(text.replace(/^﻿/, ""), {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t"],
  });
  const fatal = result.errors.find((e) => e.type === "Quotes" || e.code === "UndetectableDelimiter");
  if (fatal && result.data.length > 1) {
    return { ok: false, error: `CSV mal formado${fatal.row !== undefined ? ` cerca de la fila ${fatal.row + 2}` : ""}: revisá comillas y separadores.` };
  }
  if (fatal?.type === "Quotes") return { ok: false, error: "CSV mal formado: revisá comillas y separadores." };
  return { ok: true, format: "csv", table: result.data };
}

export async function readSpreadsheet(file: File): Promise<ReadResult> {
  if (file.size === 0) return { ok: false, error: "El archivo está vacío." };
  if (file.size > IMPORT_LIMITS.maxBytes) {
    return { ok: false, error: `El archivo pesa ${(file.size / 1048576).toFixed(1)} MB; el máximo es ${IMPORT_LIMITS.maxBytes / 1048576} MB.` };
  }
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (isOle(bytes)) return { ok: false, error: "Es un archivo .xls antiguo. Guardalo como .xlsx o .csv y volvé a intentar." };
  if (isZip(bytes)) {
    try {
      // Numbers are kept as their exact stored text, so 12.5 is never rounded into 12 or 13.
      const data = await readSheet(buffer, { parseNumber: (s: string) => s });
      return { ok: true, format: "xlsx", table: data as Cell[][] };
    } catch {
      return { ok: false, error: "El archivo XLSX no es válido o está dañado." };
    }
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Excel in Spanish often saves CSV as Windows-1252.
    text = new TextDecoder("windows-1252").decode(bytes);
  }
  return parseCsvText(text);
}
