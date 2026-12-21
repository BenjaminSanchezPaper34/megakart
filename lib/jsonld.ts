import { SITE, SITE_URL } from "./site";
import { KARTS } from "./karts";

/** JSON-LD LocalBusiness (type métier) pour la page d'accueil. */
export function localBusinessJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": ["EntertainmentBusiness", "SportsActivityLocation"],
    "@id": `${SITE_URL}/#business`,
    name: SITE.name,
    legalName: SITE.legalName,
    vatID: SITE.company.vat,
    description:
      "Circuit de karting outdoor de 1000 m à Vias-plage, homologué FFSA. Location de karts dès 3 ans, compétition, anniversaires et team building.",
    url: SITE_URL,
    telephone: "+33950289591",
    email: SITE.email,
    image: `${SITE_URL}/images/og.jpg`,
    priceRange: "5€ - 45€",
    currenciesAccepted: "EUR",
    paymentAccepted: "Carte bancaire, espèces, chèques-vacances",
    foundingDate: "1992",
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.city,
      postalCode: SITE.address.zip,
      addressRegion: SITE.address.region,
      addressCountry: SITE.address.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: SITE.geo.lat,
      longitude: SITE.geo.lng,
    },
    hasMap: SITE.mapsUrl,
    sameAs: Object.values(SITE.social),
    knowsAbout: [
      "karting",
      "karting enfant",
      "baby kart électrique",
      "compétition karting FFSA",
      "anniversaire karting",
      "team building",
      "EVG EVJF",
    ],
    areaServed: ["Vias", "Agde", "Cap d'Agde", "Béziers", "Hérault"],
    amenityFeature: [
      { "@type": "LocationFeatureSpecification", name: "Stand glaces, granités et boissons fraîches", value: true },
      { "@type": "LocationFeatureSpecification", name: "Terrasse ombragée", value: true },
      { "@type": "LocationFeatureSpecification", name: "Parking gratuit", value: true },
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
        ],
        opens: "10:00",
        closes: "00:30",
        validFrom: "2026-06-15",
        validThrough: "2026-08-31",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
        ],
        opens: "14:00",
        closes: "19:00",
        validFrom: "2026-09-01",
        validThrough: "2026-11-01",
      },
      // Dès le 2/11/2026 : mercredi, samedi et dimanche, 14 h – 18 h (lib/hours.ts).
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Wednesday", "Saturday", "Sunday"],
        opens: "14:00",
        closes: "18:00",
        validFrom: "2026-11-02",
        validThrough: "2026-12-20",
      },
      // Fêtes : fermé du 21 au 26/12, ouvert du 27/12 au 3/01 (Chantal, 20/12) sauf 31/12 et 1/01 (Roman, 21/12).
      {
        "@type": "OpeningHoursSpecification",
        opens: "00:00",
        closes: "00:00",
        validFrom: "2026-12-21",
        validThrough: "2026-12-26",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
        ],
        opens: "14:00",
        closes: "18:00",
        validFrom: "2026-12-27",
        validThrough: "2027-01-03",
      },
      {
        "@type": "OpeningHoursSpecification",
        opens: "00:00",
        closes: "00:00",
        validFrom: "2026-12-31",
        validThrough: "2027-01-01",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
        ],
        opens: "14:00",
        closes: "19:00",
        validFrom: "2027-03-01",
        validThrough: "2027-06-14",
      },
      // Fermetures lundi + mardi d'octobre hors vacances (convention schema.org : 00:00–00:00 = fermé).
      ...["2026-10-05", "2026-10-06", "2026-10-12", "2026-10-13"].map((d) => ({
        "@type": "OpeningHoursSpecification",
        opens: "00:00",
        closes: "00:00",
        validFrom: d,
        validThrough: d,
      })),
    ],
    makesOffer: [
      ...KARTS.map((k) => ({
        "@type": "Offer",
        name: `Session ${k.name} (${k.session})`,
        price: k.price,
        priceCurrency: "EUR",
      })),
      // Tarif étudiant (université), sur présentation de la carte d'étudiant
      ...KARTS.filter((k) => k.studentPrice).map((k) => ({
        "@type": "Offer",
        name: `Session ${k.name} (${k.session}), tarif étudiant sur présentation de la carte d'étudiant`,
        price: k.studentPrice,
        priceCurrency: "EUR",
      })),
    ],
  };
}

/**
 * WebSite — rattache toutes les pages à une entité nommée unique.
 * C'est ce nœud que les moteurs (et les IA) utilisent pour comprendre
 * que « MegaKart », « MEGA KART » et megakart.fr désignent la même chose.
 */
export function webSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE.name,
    alternateName: [SITE.company.tradeName, "MegaKart Vias", "Karting Vias"],
    inLanguage: "fr-FR",
    publisher: { "@id": `${SITE_URL}/#business` },
  };
}

/** BreadcrumbList pour les pages intérieures. */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
      ...items.map((it, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: it.name,
        item: `${SITE_URL}${it.path}`,
      })),
    ],
  };
}

/**
 * Événements datés de l'agenda (schema.org Event).
 * Seuls les temps forts CONFIRMÉS à date unique sont publiés.
 */
export function agendaJsonLd(
  items: {
    date: string;
    /** Heure de départ HH:MM (Paris, heure d'hiver pour les dates de fin d'année). */
    heure?: string;
    name: string;
    slug?: string;
    /** Page de la course (sinon l'agenda). */
    path?: string;
    description: string;
    price?: number;
    /** Chemin d'image depuis /images (sinon l'OG du site). */
    image?: string;
    /** Plus de place : l'offre passe en SoldOut. */
    complet?: boolean;
  }[]
) {
  // Google ne résout pas un simple { "@id" } pour l'organisateur : il veut
  // le nom et l'URL en clair. Même entité que le LocalBusiness de l'accueil.
  const organizer = {
    "@type": "Organization",
    "@id": `${SITE_URL}/#business`,
    name: SITE.name,
    url: SITE_URL,
  };
  const place = {
    "@type": "Place",
    name: SITE.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.city,
      postalCode: SITE.address.zip,
      addressCountry: SITE.address.country,
    },
  };
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/agenda`,
    name: "Agenda MegaKart : courses & offres de fin d'année 2026",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((e, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Event",
          name: `${e.name}, MegaKart Vias`,
          startDate: e.heure ? `${e.date}T${e.heure}:00+01:00` : e.date,
          // Toutes ces dates sont des journées uniques.
          endDate: e.date,
          eventStatus: "https://schema.org/EventScheduled",
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          location: place,
          image: [`${SITE_URL}/images/${e.image ?? "og.jpg"}`],
          description: e.description,
          organizer,
          // Pas de tête d'affiche : c'est le circuit qui fait le spectacle.
          performer: organizer,
          url: `${SITE_URL}${e.path ?? "/agenda"}`,
          ...(e.price !== undefined && {
            offers: {
              "@type": "Offer",
              price: e.price,
              priceCurrency: "EUR",
              availability: e.complet ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
              url: `${SITE_URL}${e.path ?? "/agenda"}`,
            },
          }),
        },
      })),
    },
  };
}

/** FAQPage — utilisé sur la page tarifs. */
export function faqJsonLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}
