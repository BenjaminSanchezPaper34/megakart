"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { buildCalendar, getOperation, formatDate, type CalendarDay } from "@/lib/agenda";
import { fermetureDu } from "@/lib/hours";

type Highlight = {
  slug: string;
  title: string;
  /** Accroche courte, seule visible sur petit écran. */
  short: string;
  /** Phrase complète, réservée au desktop. */
  detail: string;
  /** Fond du bandeau + couleur du texte. */
  tone: string;
  cta: string;
  /** Lien du bandeau quand l'offre n'a pas de fiche dans l'agenda. */
  href?: string;
};

/** Ce qui prime quand plusieurs offres tombent le même jour. */
function highlightFor(d: CalendarDay): Highlight | null {
  if (d.event?.op) {
    const op = getOperation(d.event.op);
    const alsoPack =
      d.packDecouverte && op?.endsAt
        ? ` Course terminée à ${op.endsAt} : le Pack Découverte prend le relais l'après-midi.`
        : "";
    return {
      slug: d.event.op,
      title: d.event.label,
      short: op?.price ?? "Course du jour",
      detail: `${op?.summary ?? ""}${alsoPack}`,
      tone: "bg-race text-white",
      cta: "Le détail de la course",
    };
  }
  // Soirée spéciale sans fiche course (Nocturne Halloween) : elle prime sur la
  // promo du jour, rappelée dans la phrase.
  if (d.event) {
    return {
      slug: "calendrier",
      title: d.event.label,
      short: d.event.note ?? "Soirée spéciale",
      detail: `${d.event.note ?? ""}.${d.promo ? ` Et toujours : ${d.promo}.` : ""}`,
      // Orange citrouille : couleur d'un soir, hors palette comme le bleu du 2+1.
      tone: "bg-[#f26b1d] text-white",
      cta: "Voir l'agenda",
      href: "/agenda#calendrier",
    };
  }
  if (d.aVolonte) {
    return {
      slug: "mercredi-a-volonte",
      title: "À volonté",
      short: "Dès 29€, roulage illimité",
      detail: "Un tarif unique, du roulage à volonté : 29€ en kart enfant, 59€ en 280cc, 69€ en 390cc.",
      tone: "bg-flag text-asphalt",
      cta: "Comment ça marche",
    };
  }
  if (d.packDecouverte) {
    return {
      slug: "pack-decouverte",
      title: "Pack Découverte",
      short: "49€ au lieu de 76€, coaching offert",
      detail:
        "3 sessions de 8 min (390cc, 390cc puis RX250) avec coaching privé offert par un moniteur.",
      tone: "bg-chalk text-asphalt",
      cta: "Tout savoir sur le pack",
    };
  }
  if (d.promo) {
    return {
      slug: "tout-a-10",
      title: "Tout à 10 €",
      short: "Toutes les sessions, du 27 au 30/12",
      detail: "Quatre jours pour finir l'année : toutes les sessions à 10 €, de 14 h à 18 h. Sans réservation, il suffit de passer.",
      tone: "bg-[#2e7cf6] text-white",
      cta: "Les dates de l'offre",
    };
  }
  return null;
}

/**
 * Bandeau « l'offre du jour » : ce qui se passe aujourd'hui sur le circuit.
 * Calculé côté client (le site est prérendu, la date du visiteur fait foi).
 * Le bandeau entier est cliquable et mène à la fiche de l'offre : sur petit
 * écran on ne garde donc que le titre et une accroche, le détail vit là-bas.
 */
export default function TodayOffer() {
  const months = useMemo(buildCalendar, []);
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    setToday(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
        now.getDate()
      ).padStart(2, "0")}`
    );
  }, []);

  if (!today) return null;

  const days = months.flatMap((m) => m.days);
  const day = days.find((d) => d.iso === today);
  if (!day) return null;

  // Fermeture exceptionnelle : elle passe avant toute offre.
  const fermeture = fermetureDu(today);
  const todays: Highlight | null = fermeture
    ? {
        slug: "fermeture",
        title: fermeture.titre,
        short: fermeture.detail,
        detail: fermeture.detail,
        tone: "bg-race text-white",
        cta: "Nous contacter",
        href: "/contact",
      }
    : highlightFor(day);
  // Une course complète ne s'annonce pas à l'avance : le bandeau passe à l'offre suivante.
  const nextDay = todays ? null : days.find((d) => d.iso > today && !d.event?.full && highlightFor(d) !== null);
  const shown = todays ?? (nextDay ? highlightFor(nextDay) : null);
  if (!shown) return null;

  const offerDate = todays ? today : nextDay!.iso;
  const date = formatDate(offerDate);
  const weekday = `${date.weekday.charAt(0).toUpperCase()}${date.weekday.slice(1)}`;
  const when = todays ? "Aujourd'hui" : `${weekday} ${date.day} ${date.month}`;

  return (
    <Link
      href={shown.href ?? `/agenda#${shown.slug}`}
      aria-label={`${when} : ${shown.title}. Voir le détail`}
      data-track="offre-du-jour"
      className={`group block ${shown.tone}`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 py-4 md:gap-6 md:px-8 md:py-5">
        {/* Même hiérarchie typographique dans les deux blocs : titre puis sous-titre. */}
        <div className="flex min-w-0 flex-1 items-stretch gap-3 md:gap-6">
          <time dateTime={offerDate} className="shrink-0 border-r border-current/25 pr-3 md:pr-6">
            <span className="display block whitespace-nowrap text-2xl leading-tight lg:text-3xl">
              {date.day} {date.month}
            </span>
            <span className="mt-0.5 block text-sm leading-snug lg:mt-1 lg:text-base lg:leading-relaxed">
              {todays ? "Aujourd'hui" : weekday}
            </span>
          </time>

          <div className="min-w-0 flex-1">
            <p className="display text-2xl leading-tight lg:text-3xl">
              {shown.title}
            </p>
            {/* Accroche courte jusqu'à la tablette, phrase complète au-delà */}
            <p className="mt-0.5 text-sm leading-snug opacity-90 lg:hidden">{shown.short}</p>
            <p className="mt-1 hidden max-w-3xl text-base leading-relaxed opacity-90 lg:block">
              {shown.detail}
            </p>
          </div>
        </div>

        <span className="hidden shrink-0 lg:block">
          <span className="btn btn-on-color">{shown.cta}</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 lg:hidden"
        >
          <path d="M5 12h14m0 0l-6-6m6 6l-6 6" />
        </svg>
      </div>
    </Link>
  );
}
