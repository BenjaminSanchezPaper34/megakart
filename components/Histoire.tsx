import Image from "next/image";
import { JALONS, type Jalon } from "@/lib/histoire";

/**
 * Frise chronologique du circuit, en défilement latéral (15/10) : une carte par
 * jalon, posée sur une ligne horizontale avec sa pastille. Swipe au doigt,
 * flèches (RowArrows, cible [data-histoire]) à la souris. Les photos d'archives,
 * quand elles seront scannées, s'affichent en tête de carte, angles arrondis.
 * Même bande et mêmes cartes que les karts et les courses de l'accueil (21/12) :
 * d'un bord à l'autre de l'écran, trois cartes calées sur la grille, la suivante
 * dépasse ; carte en dégradé avec le tracé du circuit en filigrane.
 */
export default function Histoire() {
  return (
    <ol
      data-histoire
      className="no-scrollbar mt-(--section-gap) grid auto-cols-[85%] grid-flow-col gap-5 overflow-x-auto pb-4 pt-2 snap-x snap-mandatory sm:auto-cols-[60%] md:auto-cols-[44%] lg:auto-cols-[calc((min(100vw-4rem,76rem)-2.5rem)/3)]"
      style={{
        marginInline: "calc(50% - 50vw)",
        paddingInline: "var(--site-gutter)",
        scrollPaddingInline: "var(--site-gutter)",
      }}
    >
      {JALONS.map((jalon, i) => (
        <JalonCard key={jalon.year} jalon={jalon} last={i === JALONS.length - 1} />
      ))}
    </ol>
  );
}

function JalonCard({ jalon, last }: { jalon: Jalon; last: boolean }) {
  const photos = jalon.photos ?? [];
  return (
    <li className="relative flex snap-start flex-col">
      {/* La ligne de la frise : elle file vers le jalon suivant. */}
      <div className="relative mb-6 flex h-6 items-center">
        <span
          aria-hidden="true"
          className={`absolute left-3 top-1/2 h-px -translate-y-1/2 ${
            last ? "w-1/2 bg-gradient-to-r from-white/25 to-transparent" : "-right-5 bg-gradient-to-r from-race to-white/20"
          }`}
        />
        <span
          aria-hidden="true"
          className={`relative h-6 w-6 rounded-full ${jalon.highlight ? "bg-race" : "bg-asphalt-3 ring-1 ring-inset ring-white/25"}`}
        />
      </div>

      <article className="race-event-card relative flex flex-1 flex-col overflow-hidden border border-white/10 bg-gradient-to-br from-asphalt-2 via-asphalt-2 to-asphalt-3 p-5 sm:p-6">
        {/* Filigrane : le tracé du circuit, comme sur les fiches karts. */}
        <Image
          src="/images/TRACECIRCUIT-MEGAKART.svg"
          alt=""
          aria-hidden="true"
          width={161}
          height={104}
          className="pointer-events-none absolute -right-6 top-6 w-[60%] opacity-[0.06]"
        />
        {photos.length > 0 && (
          <div className={`relative mb-5 grid gap-3 ${photos.length > 1 ? "grid-cols-2" : ""}`}>
            {photos.map((photo) => (
              <figure key={photo.src}>
                <div className="race-event-card relative aspect-[4/3] overflow-hidden bg-asphalt-3">
                  <Image src={`/images/${photo.src}`} alt={photo.alt} fill sizes="(min-width: 1024px) 25vw, 80vw" className="object-cover" />
                </div>
                {photo.caption && <figcaption className="mt-2 text-sm leading-snug text-chalk-60">{photo.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}
        {/* L'année à la place du prix des fiches karts ; la pastille rouge de la frise suffit à marquer les temps forts. */}
        <p className="display relative text-5xl leading-none text-chalk sm:text-6xl">{jalon.year}</p>
        <h3 className="display relative mt-3 text-2xl text-chalk">{jalon.title}</h3>
        {jalon.text.map((p) => (
          <p key={p} className="relative mt-3 text-base leading-relaxed text-chalk-60">
            {p}
          </p>
        ))}
      </article>
    </li>
  );
}
