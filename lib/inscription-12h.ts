/**
 * Les 12 Heures (avec l'écurie Vortex) — réglages de l'épreuve et modèle
 * d'inscription partagé entre le formulaire (client) et la route (serveur).
 *
 * Toutes les valeurs affichées sur la page et dans les e-mails viennent de
 * DOUZE_H : quand le client confirme un point, on change UNE ligne ici.
 * Source : réunion Vortex + Lucas du 29/09/2026 (Pocket), puis réponses
 * d'Emma du 08/10/2026 (date, horaires, tarif, places, repas, âge, paiement).
 */

export const DOUZE_H_SLUG = "12-heures";

export const DOUZE_H = {
  date: "2026-12-19",
  /** Emma 08/10 : accueil 10h, essais et qualifs 10h30, départ 12h, fin minuit. */
  depart: "12h",
  arrivee: "minuit",
  accueil: "10h" as string | null,
  essais: "10h30",
  /** Fiche équipage Vortex (04/12) : repas du midi et du soir offerts aux pilotes, boissons, espace chauffé. Tarif par équipe, de 2 à 6 pilotes. */
  prixEquipe: 1500,
  /** Emma et Benjamin, 04/11 : acompte par virement avant le 19/11, solde sur place. Le RIB vit dans les
   *  variables Vercel (DOUZE_H_TITULAIRE, DOUZE_H_IBAN, DOUZE_H_BIC) : ce dépôt est public. */
  acompte: 300,
  /** Acompte rendu si l'équipe annule avant cette date. */
  remboursableAvant: "2026-11-19",
  /** Ouvert dès 14 ans. */
  ageMin: 14,
  pilotesMin: 2,
  pilotesMax: 6,
  /** Réunion : 15 équipes max (25 karts dont 5 prêtés par Sodi). */
  placesMax: 15,
  /** Groupe WhatsApp 21/10 (Lucas, Emma) : 10 équipes (8 + 2 inscrites en ligne : RND Racing, Démolition team) ;
   *  22/10 (Emma) : + Les Pet au casque → 11 ; 04/11 (Emma) : formulaire venu de Google validé → 12 ;
   *  20/11 (Benjamin) : équipe d'Hugo Sebbane, inscrite auprès de Lucas → 13 ;
   *  29/11 (Emma, WhatsApp) : recompte 6 équipes Vortex + 6 MegaKart → 12 ;
   *  30/11 (Emma) : nouvelle équipe confirmée → 13 ;
   *  05/12 (Emma, WhatsApp) : recompte 4 équipes Vortex + 5 sûres MegaKart → 9 ;
   *  12/12 (Lucas, WhatsApp) : équipe du papa de Hugo → 10.
   *  À mettre à jour au fil des inscriptions. */
  placesPrises: 10,
  /** Accompagnant : 40 € par personne (repas du midi et du soir, boissons, espace chauffé sur bracelet). Fiche Vortex 04/12. */
  repasAccompagnant: 40 as number | null,
  karts: "Sodi RT10 390cc",
  /** Règlement vulgarisé, tel que décrit par Vortex en réunion. */
  arretsMin: 36,
  ravitos: 12,
} as const;

/**
 * Tarif affiché : « 1 500 € ». Espace insécable classique plutôt que
 * l'espace fine de toLocaleString, absente de la police de titre.
 */
export function prixEquipe() {
  return `${String(DOUZE_H.prixEquipe).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0€`;
}

/** Solde réglé sur place le jour de la course. */
export function soldeEquipe() {
  return DOUZE_H.prixEquipe - DOUZE_H.acompte;
}

export function placesRestantes() {
  return Math.max(0, DOUZE_H.placesMax - DOUZE_H.placesPrises);
}

export const PROFILS = [
  "Entre amis",
  "Entreprise / fin d'année",
  "Club ou habitués de l'endurance",
] as const;

export type InscriptionDouzeH = {
  team: string;
  profil: string;
  /** Nom de la société, si l'équipe vient d'une entreprise (facturation). */
  societe: string;
  /** Pilotes au total, capitaine compris. */
  nbPilotes: number;
  captain: { name: string; phone: string; email: string };
  /** Les autres pilotes (nbPilotes - 1). Facultatifs : ils peuvent être donnés plus tard. */
  pilots: string[];
  /** Accompagnants qui souhaitent manger sur place. */
  accompagnants: number;
  message: string;
  consent: boolean;
  /** Piège à robots : doit rester vide. */
  website?: string;
};

const clean = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Normalise et valide une soumission. Les coéquipiers sont facultatifs :
 * une équipe d'entreprise ne connaît souvent pas ses pilotes deux mois
 * avant — on ne bloque pas l'inscription pour ça.
 */
export function parseInscriptionDouzeH(
  raw: unknown
): { ok: true; data: InscriptionDouzeH } | { ok: false; errors: Record<string, string> } {
  const r = (raw ?? {}) as Record<string, unknown>;
  const cap = (r.captain ?? {}) as Record<string, unknown>;
  const rawPilots = Array.isArray(r.pilots) ? r.pilots : [];
  const nbPilotes = clamp(Math.round(Number(r.nbPilotes) || DOUZE_H.pilotesMin), DOUZE_H.pilotesMin, DOUZE_H.pilotesMax);

  const data: InscriptionDouzeH = {
    team: clean(r.team, 80),
    profil: clean(r.profil, 60),
    societe: clean(r.societe, 120),
    nbPilotes,
    captain: {
      name: clean(cap.name, 80),
      phone: clean(cap.phone, 30),
      email: clean(cap.email, 120).toLowerCase(),
    },
    pilots: Array.from({ length: nbPilotes - 1 }, (_, i) => clean(rawPilots[i], 80)),
    accompagnants: clamp(Math.round(Number(r.accompagnants) || 0), 0, 30),
    message: clean(r.message, 1500),
    consent: r.consent === true,
    website: clean(r.website, 200),
  };

  const errors: Record<string, string> = {};
  if (data.team.length < 2) errors.team = "Donnez un nom à votre équipe.";
  if (data.captain.name.length < 2) errors["captain.name"] = "Le nom du capitaine est requis.";
  if (data.captain.phone.replace(/\D/g, "").length < 9)
    errors["captain.phone"] = "Un numéro de téléphone valide est requis.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.captain.email))
    errors["captain.email"] = "Une adresse e-mail valide est requise.";
  if (data.profil === PROFILS[1] && data.societe.length < 2)
    errors.societe = "Indiquez le nom de l'entreprise (pour la facture).";
  if (!data.consent) errors.consent = "Nous avons besoin de votre accord pour traiter l'inscription.";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}
