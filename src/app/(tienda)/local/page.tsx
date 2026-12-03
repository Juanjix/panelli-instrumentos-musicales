import type { Metadata } from "next";
import { PENDING, site } from "@/config/site";
import { PageHeader } from "@/components/layout/page-header";
import { StorePhotoImage } from "@/components/media/store-photo";
import { storePhotos } from "@/data/store-photos";
import { pad2 } from "@/lib/format";

export const metadata: Metadata = { title: "El local" };

/** Interior photos, in a uniform 4:5 frame close to their native width. */
const salon = [storePhotos.coleccion, storePhotos.semisolida, storePhotos.salon];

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
  const fachada = storePhotos.fachada;
  return (
    <div className="container-taller">
      <PageHeader
        crumbs={[{ label: "Inicio", href: "/" }, { label: "El local" }]}
        title={`${site.name} en ${site.location.city}`}
        description="Esta sección reúne la información del local. Los datos se publican una vez confirmados con el comercio."
      />
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
        <dl className="border-t border-ink lg:col-span-7">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 border-b border-rule py-4 text-[1rem] sm:grid-cols-[12rem_1fr]">
              <dt className="label pt-1 text-stone">{k}</dt>
              <dd className={v ? "" : "text-stone italic"}>{v ?? PENDING}</dd>
            </div>
          ))}
        </dl>
        <figure className="max-w-[24rem] lg:col-span-4 lg:col-start-9">
          <div
            className="relative overflow-hidden border border-ink bg-ink"
            style={{ aspectRatio: `${fachada.width} / ${fachada.height}` }}
          >
            <StorePhotoImage photo={fachada} sizes="24rem" priority />
          </div>
          <figcaption className="mt-2 font-mono text-[0.75rem] text-stone">
            Fig. 01 — {fachada.caption}
          </figcaption>
        </figure>
      </div>

      <section className="mt-16 border-t border-ink pt-5 sm:mt-20">
        <h2 className="label text-stone">En el salón</h2>
        <ul className="mt-6 grid gap-x-8 gap-y-10 sm:grid-cols-3">
          {salon.map((photo, i) => (
            <li key={photo.id}>
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden border border-ink bg-ivory-deep">
                  <StorePhotoImage photo={photo} sizes="(min-width: 40rem) 30vw, 100vw" />
                </div>
                <figcaption className="mt-2 font-mono text-[0.75rem] text-stone">
                  Fig. {pad2(i + 2)} — {photo.caption}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
