"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { formatARS } from "@/lib/format";
import { readSpreadsheet } from "@/lib/spreadsheet";
import { IMPORT_COLUMNS, IMPORT_LIMITS, analyzeImport, type ImportPlan, type RowKind } from "@/domain/import";
import { upsertOverlay } from "@/domain/catalog";
import { storedCatalogSize, taxonomy, useCatalogStore } from "@/stores/catalog-store";
import { AdminTitle, BTN_PRIMARY, BTN_SECONDARY, Loading, TD, TH } from "./ui";

const FIXTURES = [
  { href: "/demo/importacion/plantilla-importacion.csv", label: "Plantilla vacía (CSV)" },
  { href: "/demo/importacion/ejemplo-valido.csv", label: "Ejemplo válido (CSV)" },
  { href: "/demo/importacion/ejemplo-valido.xlsx", label: "Ejemplo válido (XLSX)" },
  { href: "/demo/importacion/ejemplo-invalido.csv", label: "Ejemplo con errores (CSV)" },
  { href: "/demo/importacion/catalogo-3000.csv", label: "Catálogo grande, 3.000 filas (CSV)" },
];

const KIND_LABEL: Record<RowKind, string> = { new: "Nuevo", updated: "Actualiza", unchanged: "Sin cambios", invalid: "Con errores" };
const PAGE = 50;

type Stage =
  | { name: "idle" }
  | { name: "reading"; file: string }
  | { name: "error"; file: string; error: string }
  | { name: "preview"; file: string; format: string; plan: ImportPlan; revision: number; ms: { read: number; analyze: number } }
  | { name: "done"; file: string; plan: ImportPlan; ms: number; bytes: number };

export function ImportView() {
  const hydrated = useCatalogStore((s) => s.hydrated);
  const [stage, setStage] = useState<Stage>({ name: "idle" });
  const [filter, setFilter] = useState<RowKind | "all">("all");
  const [page, setPage] = useState(1);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  if (!hydrated) return <Loading />;

  async function handle(file: File) {
    busy.current = false;
    setSaveError(null);
    setFilter("all");
    setPage(1);
    setStage({ name: "reading", file: file.name });
    const t0 = performance.now();
    const read = await readSpreadsheet(file);
    const t1 = performance.now();
    if (!read.ok) {
      setStage({ name: "error", file: file.name, error: read.error });
      return;
    }
    // Preview works on a snapshot; nothing is written until confirmation.
    const { all, revision } = useCatalogStore.getState();
    const plan = analyzeImport(read.table, all, taxonomy, new Date().toISOString().slice(0, 10));
    const t2 = performance.now();
    setStage({ name: "preview", file: file.name, format: read.format.toUpperCase(), plan, revision, ms: { read: t1 - t0, analyze: t2 - t1 } });
  }

  function confirm() {
    if (stage.name !== "preview" || !stage.plan.canApply || busy.current) return;
    busy.current = true;
    const state = useCatalogStore.getState();
    if (state.revision !== stage.revision) {
      // The catalogue changed since the preview: re-validate instead of applying a stale plan.
      busy.current = false;
      setSaveError("El catálogo cambió desde la vista previa. Volvé a cargar el archivo para revisarlo de nuevo.");
      return;
    }
    const t0 = performance.now();
    const result = state.commit(upsertOverlay(state.overlay, stage.plan.changed));
    const ms = performance.now() - t0;
    if (!result.ok) {
      busy.current = false;
      setSaveError(result.error);
      return;
    }
    // busy stays set: the plan was applied and the confirm button is replaced by the summary.
    setStage({ name: "done", file: stage.file, plan: stage.plan, ms, bytes: storedCatalogSize() });
  }

  return (
    <div>
      <AdminTitle
        title="Importar productos"
        description="Cargá una planilla CSV o XLSX para dar de alta productos o actualizar precio y stock por SKU. El archivo se procesa en este navegador y no se sube a ningún servidor."
      />

      {(stage.name === "idle" || stage.name === "error" || stage.name === "reading") && (
        <div className="grid gap-10 lg:grid-cols-12 [&>*]:min-w-0">
          <div className="lg:col-span-7">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files[0];
                if (f) void handle(f);
              }}
              className={`flex flex-col items-center justify-center gap-4 border border-dashed px-6 py-14 text-center ${dragging ? "border-copper-text bg-ivory" : "border-ink"}`}
              data-testid="dropzone"
            >
              <FileSpreadsheet aria-hidden className="size-8 text-stone" strokeWidth={1.4} />
              <p className="font-serif text-[1.375rem]">Arrastrá un archivo acá</p>
              <p className="text-[0.875rem] text-stone">
                CSV (coma o punto y coma) o XLSX · hasta {IMPORT_LIMITS.maxBytes / 1048576} MB y{" "}
                {IMPORT_LIMITS.maxRows.toLocaleString("es-AR")} filas
              </p>
              <label className={`${BTN_PRIMARY} cursor-pointer`}>
                Elegir archivo
                <input
                  ref={input}
                  type="file"
                  accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  className="sr-only"
                  data-testid="import-file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handle(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <div role="status" aria-live="polite" className="empty:hidden">
              {stage.name === "reading" && <p className="mt-4 text-[0.875rem]">Leyendo «{stage.file}»…</p>}
              {stage.name === "error" && (
                <p className="mt-4 border-l-2 border-copper-text py-1 pl-3 text-[0.875rem]" data-testid="import-error">
                  No pudimos leer «{stage.file}»: {stage.error}
                </p>
              )}
            </div>
          </div>
          <aside className="space-y-8 lg:col-span-5">
            <section aria-labelledby="ejemplos">
              <h2 id="ejemplos" className="font-serif text-[1.375rem]">
                Archivos de ejemplo
              </h2>
              <p className="mt-1 text-[0.8125rem] text-stone">Datos ficticios de «Marca Demo», listos para la presentación.</p>
              <ul className="mt-3 divide-y divide-rule border-y border-rule text-[0.9375rem]">
                {FIXTURES.map((f) => (
                  <li key={f.href}>
                    <a href={f.href} download className="flex min-h-11 items-center justify-between gap-3 hover:text-copper-text">
                      {f.label}
                      <Download aria-hidden className="size-4" strokeWidth={1.6} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="formato">
              <h2 id="formato" className="font-serif text-[1.375rem]">
                Formato
              </h2>
              <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-[0.8125rem]">
                <thead>
                  <tr>
                    <th className={TH}>Columna</th>
                    <th className={TH}>Obligatoria</th>
                    <th className={TH}>Qué va</th>
                  </tr>
                </thead>
                <tbody>
                  {IMPORT_COLUMNS.map((c) => (
                    <tr key={c.key}>
                      <td className={`${TD} font-mono`}>{c.label}</td>
                      <td className={TD}>{c.required === "siempre" ? "Siempre" : c.required === "alta" ? "En altas" : "No"}</td>
                      <td className={TD}>{c.help}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              <p className="mt-3 text-[0.75rem] leading-relaxed text-stone">
                El SKU decide si la fila es un alta o una actualización. En SKU existentes no se cambian marca, categoría ni
                modelo; en variantes solo precio y stock. Los precios con puntos, comas o decimales se rechazan para no
                adivinar montos. No se evalúan fórmulas ni macros.
              </p>
            </section>
          </aside>
        </div>
      )}

      {stage.name === "preview" && (
        <Preview
          stage={stage}
          filter={filter}
          setFilter={(f) => {
            setFilter(f);
            setPage(1);
          }}
          page={page}
          setPage={setPage}
          onConfirm={confirm}
          onCancel={() => setStage({ name: "idle" })}
          saveError={saveError}
        />
      )}

      {stage.name === "done" && (
        <div className="max-w-2xl border-t border-ink pt-6" role="status" data-testid="import-done">
          <p className="label text-copper-text">Importación aplicada</p>
          <h2 className="mt-2 font-serif text-[2rem]">Listo, el catálogo de la demo se actualizó.</h2>
          <ul className="mt-4 space-y-1 text-[0.9375rem]">
            <li>
              <span className="font-mono tabular">{stage.plan.summary.new}</span> productos nuevos
            </li>
            <li>
              <span className="font-mono tabular">{stage.plan.summary.updated}</span> SKU actualizados
            </li>
            <li>
              <span className="font-mono tabular">{stage.plan.summary.unchanged}</span> filas sin cambios
            </li>
          </ul>
          <p className="mt-3 text-[0.8125rem] text-stone">
            Guardado en {Math.round(stage.ms)} ms · catálogo local de {(stage.bytes / 1024).toFixed(0)} KB en este navegador.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/productos" className={BTN_PRIMARY}>
              Ver la tienda
            </Link>
            <Link href="/admin/productos" className={BTN_SECONDARY}>
              Ver productos
            </Link>
            <button type="button" onClick={() => setStage({ name: "idle" })} className={BTN_SECONDARY}>
              Importar otro archivo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Preview({
  stage,
  filter,
  setFilter,
  page,
  setPage,
  onConfirm,
  onCancel,
  saveError,
}: {
  stage: Extract<Stage, { name: "preview" }>;
  filter: RowKind | "all";
  setFilter: (f: RowKind | "all") => void;
  page: number;
  setPage: (n: number) => void;
  onConfirm: () => void;
  onCancel: () => void;
  saveError: string | null;
}) {
  const { plan } = stage;
  if (plan.fileErrors.length) {
    return (
      <div className="max-w-2xl" data-testid="import-file-errors">
        <p className="font-medium">«{stage.file}» no se puede importar:</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.9375rem] text-copper-text">
          {plan.fileErrors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <button type="button" onClick={onCancel} className={`${BTN_SECONDARY} mt-6`}>
          Elegir otro archivo
        </button>
      </div>
    );
  }
  const rows = filter === "all" ? plan.rows : plan.rows.filter((r) => r.kind === filter);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE, current * PAGE);
  const counts: { key: RowKind | "all"; label: string; n: number }[] = [
    { key: "all", label: "Filas procesadas", n: plan.summary.total },
    { key: "new", label: "Productos nuevos", n: plan.summary.new },
    { key: "updated", label: "SKU que se actualizan", n: plan.summary.updated },
    { key: "unchanged", label: "Sin cambios", n: plan.summary.unchanged },
    { key: "invalid", label: "Con errores", n: plan.summary.invalid },
  ];

  return (
    <div data-testid="import-preview">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-[0.9375rem]">
          Vista previa de <span className="font-medium">«{stage.file}»</span> ({stage.format}) · nada se guardó todavía.
        </p>
        <p className="font-mono text-[0.75rem] text-stone">
          lectura {Math.round(stage.ms.read)} ms · validación {Math.round(stage.ms.analyze)} ms
        </p>
      </div>
      <div className="mt-4 grid grid-cols-2 border-t border-l border-rule sm:grid-cols-5" role="tablist" aria-label="Filtrar filas">
        {counts.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={filter === c.key}
            onClick={() => setFilter(c.key)}
            className={`border-r border-b border-rule p-3 text-left ${filter === c.key ? "bg-ivory" : "hover:bg-ivory/60"}`}
            data-summary={c.key}
          >
            <span className="label block text-stone">{c.label}</span>
            <span className={`mt-2 block font-mono text-[1.375rem] tabular ${c.key === "invalid" && c.n > 0 ? "text-copper-text" : ""}`}>{c.n}</span>
          </button>
        ))}
      </div>

      {plan.summary.invalid > 0 ? (
        <p className="mt-4 border-l-2 border-copper-text py-1 pl-3 text-[0.875rem]" data-testid="import-blocked">
          Hay {plan.summary.invalid} {plan.summary.invalid === 1 ? "fila con errores" : "filas con errores"}. Corregilas en la
          planilla y volvé a cargarla: no se importa nada hasta que todas sean válidas.
        </p>
      ) : !plan.canApply ? (
        <p className="mt-4 border-l-2 border-ink py-1 pl-3 text-[0.875rem]">El archivo no trae cambios para el catálogo actual.</p>
      ) : null}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[52rem] border-collapse text-[0.8125rem]" data-testid="import-rows">
          <thead>
            <tr>
              <th className={TH}>Fila</th>
              <th className={TH}>SKU</th>
              <th className={TH}>Producto</th>
              <th className={TH}>Resultado</th>
              <th className={`${TH} text-right`}>Precio</th>
              <th className={`${TH} text-right`}>Stock</th>
              <th className={TH}>Detalle</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.row} data-kind={r.kind}>
                <td className={`${TD} font-mono tabular`}>{r.row}</td>
                <td className={`${TD} font-mono`}>{r.sku || "—"}</td>
                <td className={TD}>{r.name || "—"}</td>
                <td className={TD}>
                  <span className={r.kind === "invalid" ? "text-copper-text" : r.kind === "unchanged" ? "text-stone" : ""}>{KIND_LABEL[r.kind]}</span>
                </td>
                <td className={`${TD} text-right font-mono tabular whitespace-nowrap`}>
                  <Change before={r.before?.price} after={r.after?.price} money />
                </td>
                <td className={`${TD} text-right font-mono tabular whitespace-nowrap`}>
                  <Change before={r.before?.stock} after={r.after?.stock} />
                </td>
                <td className={TD}>
                  {r.errors.length ? (
                    <ul className="space-y-0.5 text-copper-text">
                      {r.errors.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  ) : r.fields?.length ? (
                    <span className="text-stone">Cambia: {r.fields.join(", ")}</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="Páginas de la vista previa" className="mt-3 flex items-center justify-between text-[0.875rem]">
          <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} className="min-h-11 underline underline-offset-4 disabled:text-rule disabled:no-underline">
            Anterior
          </button>
          <span className="font-mono text-stone tabular">
            Página {current} de {pages} · {rows.length} filas
          </span>
          <button type="button" disabled={current >= pages} onClick={() => setPage(current + 1)} className="min-h-11 underline underline-offset-4 disabled:text-rule disabled:no-underline">
            Siguiente
          </button>
        </nav>
      )}

      <div role="alert" className="empty:hidden">
        {saveError && <p className="mt-4 border-l-2 border-copper-text py-1 pl-3 text-[0.875rem]" role="alert" data-testid="import-save-error">{saveError}</p>}
      </div>
      <div className="mt-6 flex flex-wrap gap-3 border-t border-ink pt-5">
        <button type="button" onClick={onConfirm} disabled={!plan.canApply} className={BTN_PRIMARY} data-testid="import-confirm">
          Confirmar importación
          {plan.canApply ? ` (${plan.summary.new + plan.summary.updated})` : ""}
        </button>
        <button type="button" onClick={onCancel} className={BTN_SECONDARY}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function Change({ before, after, money }: { before?: number; after?: number; money?: boolean }) {
  const f = (n: number) => (money ? formatARS(n) : String(n));
  if (after === undefined) return <>{before !== undefined ? f(before) : "—"}</>;
  if (before === undefined || before === after) return <>{f(after)}</>;
  return (
    <>
      <span className="text-stone line-through">{f(before)}</span> → {f(after)}
    </>
  );
}
