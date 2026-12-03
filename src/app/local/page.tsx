import type { Metadata } from "next";
import { PENDING, site } from "@/config/site";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "El local" };

export default function StorePage() {
  const rows: [string, string | null][] = [
    ["Ciudad", `${site.location.city}, ${site.location.province}, ${site.location.country}`],
    ["Dirección", site.location.address],
    ["Horarios", site.hours?.map((h) => `${h.days}: ${h.time}`).join(" · ") ?? null],
    ["Teléfono", site.contact.phone],
    ["WhatsApp", site.contact.whatsapp],
    ["Email", site.contact.email],
    ["Instagram", site.social.instagram],
    ["Envíos", site.shipping.summary],
  ];
  return (
    <div className="container-taller">
      <PageHeader
        crumbs={[{ label: "Inicio", href: "/" }, { label: "El local" }]}
        title={`${site.name} en ${site.location.city}`}
        description="Esta sección reúne la información del local. Los datos se publican una vez confirmados con el comercio."
      />
      <dl className="max-w-3xl border-t border-ink">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 border-b border-rule py-4 text-[1rem] sm:grid-cols-[12rem_1fr]">
            <dt className="label pt-1 text-stone">{k}</dt>
            <dd className={v ? "" : "text-stone italic"}>{v ?? PENDING}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
