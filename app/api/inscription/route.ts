import { NextResponse } from "next/server";
import { Resend } from "resend";
import { SITE, SITE_URL } from "@/lib/site";
import { formatDate, getOperation } from "@/lib/agenda";
import { CENT_TOURS_SLUG, centToursDates, parseInscription, teamPricing, type Inscription } from "@/lib/inscription";
import {
  COURSE_ENFANT_SLUG,
  ENFANT,
  ageAu,
  courseEnfantDates,
  parseInscriptionEnfant,
  type InscriptionEnfant,
} from "@/lib/inscription-enfant";
import { DOUZE_H, DOUZE_H_SLUG, parseInscriptionDouzeH, prixEquipe, soldeEquipe, type InscriptionDouzeH } from "@/lib/inscription-12h";
import {
  PLEIN_GAZ,
  PLEIN_GAZ_SLUG,
  parseInscriptionPleinGaz,
  pleinGazDates,
  type InscriptionPleinGaz,
} from "@/lib/inscription-plein-gaz";

import { ajouterContact } from "@/lib/contacts";
import { EVENEMENT_SLUG, FORMULES, parseDemandeEvenement, type DemandeEvenement } from "@/lib/demande-evenement";

export const runtime = "nodejs";

/**
 * Réception d'une inscription — 100 Tours ou 12 Heures (équipe), Course Enfant
 * (parent + enfants), Trophée Plein Gaz (responsable + pilotes), selon `type`. Deux e-mails partent à chaque fois : la fiche
 * complète au circuit (SITE.email), avec « répondre à » = la personne qui
 * s'inscrit ; un accusé de réception à cette personne, avec « répondre à »
 * = circuit. Rien n'est stocké côté site ; si la case « prochaines courses »
 * est cochée (`infos`), la personne entre dans la base contacts Resend (lib/contacts.ts).
 */
const FROM = process.env.MAIL_FROM ?? `MegaKart <inscriptions@megakart.fr>`;
const TO = process.env.MAIL_TO ?? SITE.email;
/** Copie cachée des notifications internes (Benjamin, 20/11), jamais sur les confirmations aux inscrits. */
const BCC = process.env.MAIL_BCC || undefined;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const row = (k: string, v: string) =>
  `<tr><td style="padding:8px 12px 8px 0;color:#777;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:8px 0;font-weight:600;color:#111">${esc(v)}</td></tr>`;

const table = (rows: string) =>
  `<table style="width:100%;border-collapse:collapse;font-size:15px;line-height:1.4">${rows}</table>`;

/* Le bloc « à faire » en tête de la fiche interne : la balle est dans le camp du circuit. */
const aFaire = (qui: string) =>
  `<div style="margin:0 0 18px;padding:12px 14px;background:#fff1f1;border-left:4px solid #e3051b;font-size:15px;line-height:1.5;color:#111"><strong>À faire :</strong> confirmer la place à ${esc(qui)} — répondre à ce message suffit, il lui écrit directement.</div>`;

const shell = (inner: string) =>
  `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;padding:28px 22px;color:#111">${inner}
  <p style="margin:28px 0 0;font-size:13px;color:#888;line-height:1.5">MegaKart · ${esc(SITE.address.street)}, ${SITE.address.zip} ${SITE.address.city} · ${SITE.phone}<br><a href="${SITE_URL}" style="color:#888">${SITE_URL.replace("https://", "")}</a></p></div>`;

const encart = (inner: string) =>
  `<div style="margin-top:20px;padding:14px 16px;background:#f5f5f3;border-radius:10px;font-size:14px;line-height:1.55;color:#444">${inner}</div>`;

/* Case « me prévenir des prochaines courses » : stricte, absente = non. */
const veutInfos = (raw: unknown) => (raw as { infos?: unknown })?.infos === true;

const delai = `Le circuit revient vers vous <strong>sous 48 heures</strong>, par téléphone ou par e-mail, pour confirmer la place. Si quelque chose change d'ici là, répondez simplement à ce message.`;

/* ---------- 100 Tours ---------- */
function recapCentTours(d: Inscription, dateLabel: string) {
  const t = teamPricing(d.teamSize);
  return table(
    row("Course", `Les 100 Tours — ${dateLabel}`) +
      row("Équipe", `${d.team} — ${d.teamSize} pilotes`) +
      row("Tarif", `${t.perPilot}€ par pilote · ${t.total}€ l'équipe`) +
      row("Capitaine", d.captain.name) +
      row("Téléphone", d.captain.phone) +
      row("E-mail", d.captain.email) +
      d.pilots.map((n, i) => row(`${i + 2}e pilote`, n)).join("") +
      (d.experience ? row("Expérience", d.experience) : "") +
      (d.message ? row("Message", d.message) : "")
  );
}

async function envoyerCentTours(resend: Resend, raw: unknown) {
  const dates = centToursDates();
  const parsed = parseInscription(raw, dates.map((d) => d.iso));
  if (!parsed.ok) return { status: 422, body: { ok: false, errors: parsed.errors } };
  const d = parsed.data;
  if (d.website) return { status: 200, body: { ok: true } };
  const op = getOperation(CENT_TOURS_SLUG);
  const dateLabel = dates.find((x) => x.iso === d.date)?.label ?? d.date;
  const t = teamPricing(d.teamSize);

  await resend.emails.send({
    from: FROM, to: TO, bcc: BCC, replyTo: d.captain.email,
    subject: `Inscription 100 Tours · ${dateLabel} · équipe ${d.team}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">Nouvelle équipe pour les 100 Tours</h2>
      <p style="margin:0 0 14px;color:#555">Reçue depuis le formulaire du site.</p>
      ${aFaire(d.captain.name)}${recapCentTours(d, dateLabel)}`),
  });
  await resend.emails.send({
    from: FROM, to: d.captain.email, replyTo: TO,
    subject: `Votre équipe est pré-inscrite aux 100 Tours — ${dateLabel}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">C'est noté, ${esc(d.captain.name)} !</h2>
      <p style="margin:0 0 18px;color:#555;line-height:1.55">Votre équipe <strong>${esc(d.team)}</strong> est pré-inscrite aux 100 Tours du <strong>${esc(dateLabel)}</strong>. ${delai}</p>
      ${recapCentTours(d, dateLabel)}
      ${encart(`<strong style="color:#111">Le format</strong> — ${esc(op?.facts.join(" · ") ?? "")}.<br><strong style="color:#111">Votre tarif</strong> — équipe de ${d.teamSize} : ${t.perPilot}€ par pilote, soit ${t.total}€ l'équipe.`)}`),
  });
  if (veutInfos(raw)) await ajouterContact(d.captain.email, d.captain.name, "100-tours");
  return { status: 200, body: { ok: true } };
}

/* ---------- Course Enfant ---------- */
function recapEnfant(d: InscriptionEnfant, dateLabel: string) {
  const enfants = d.enfants
    .map((e, i) => {
      const age = ageAu(e.naissance, d.date);
      return row(
        d.enfants.length > 1 ? `Enfant ${i + 1}` : "Enfant",
        `${e.prenom} ${e.nom} — ${age} ans (né·e le ${e.naissance.split("-").reverse().join("/")}), ${e.taille} cm${e.habitue ? ", a déjà roulé chez MegaKart" : ", première fois"}`
      );
    })
    .join("");
  return table(
    row("Course", `Journée des enfants — ${dateLabel}, début ${ENFANT.debut}`) +
      enfants +
      row("Tarif", `${ENFANT.prix}€ par enfant · ${ENFANT.prix * d.enfants.length}€ au total`) +
      row("Parent", d.parent.name) +
      row("Téléphone", d.parent.phone) +
      row("E-mail", d.parent.email) +
      row("Autorisation", "Le responsable légal a autorisé la participation") +
      (d.message ? row("Message", d.message) : "")
  );
}

async function envoyerEnfant(resend: Resend, raw: unknown) {
  const dates = courseEnfantDates();
  const parsed = parseInscriptionEnfant(raw, dates.map((d) => d.iso));
  if (!parsed.ok) return { status: 422, body: { ok: false, errors: parsed.errors } };
  const d = parsed.data;
  if (d.website) return { status: 200, body: { ok: true } };
  const op = getOperation(COURSE_ENFANT_SLUG);
  const dateLabel = dates.find((x) => x.iso === d.date)?.label ?? d.date;
  const prenoms = d.enfants.map((e) => e.prenom).join(" et ");

  await resend.emails.send({
    from: FROM, to: TO, bcc: BCC, replyTo: d.parent.email,
    subject: `Inscription Journée des enfants · ${dateLabel} · ${prenoms} (${d.enfants.length})`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">Nouvelle inscription à la Journée des enfants</h2>
      <p style="margin:0 0 14px;color:#555">Reçue depuis le formulaire du site. Âge et taille ci-dessous sont déclarés par le parent : à vérifier à l'accueil.</p>
      ${aFaire(d.parent.name)}${recapEnfant(d, dateLabel)}`),
  });
  await resend.emails.send({
    from: FROM, to: d.parent.email, replyTo: TO,
    subject: `${prenoms} : pré-inscription à la Journée des enfants — ${dateLabel}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">C'est noté, ${esc(d.parent.name)} !</h2>
      <p style="margin:0 0 18px;color:#555;line-height:1.55"><strong>${esc(prenoms)}</strong> ${d.enfants.length > 1 ? "sont pré-inscrits" : "est pré-inscrit·e"} à la Journée des enfants du <strong>${esc(dateLabel)}</strong>. ${delai}</p>
      ${recapEnfant(d, dateLabel)}
      ${encart(`<strong style="color:#111">Le jour J</strong> — rendez-vous à ${ENFANT.debut} au circuit ; casque fourni, baskets obligatoires, vêtements flottants interdits. Prévoir une pièce d'identité de l'enfant : l'âge et la taille sont vérifiés à l'accueil.<br><strong style="color:#111">Le format</strong> — ${esc(op?.facts.join(" · ") ?? "")}.<br><strong style="color:#111">Tarif</strong> — ${ENFANT.prix}€ par enfant, réglé sur place.`)}`),
  });
  if (veutInfos(raw)) await ajouterContact(d.parent.email, d.parent.name, "course-enfant");
  return { status: 200, body: { ok: true } };
}

/* ---------- Trophée Plein Gaz ---------- */
function recapPleinGaz(d: InscriptionPleinGaz, dateLabel: string) {
  const pilotes = d.pilotes
    .map((p, i) =>
      row(
        d.pilotes.length > 1 ? `Pilote ${i + 1}` : "Pilote",
        `${p.prenom} ${p.nom}${p.habitue ? ", a déjà roulé chez MegaKart" : ", première fois"}`
      )
    )
    .join("");
  return table(
    row("Course", `Trophée Plein Gaz, ${dateLabel}`) +
      pilotes +
      row("Tarif", `${PLEIN_GAZ.prix}€ par pilote · ${PLEIN_GAZ.prix * d.pilotes.length}€ au total`) +
      row("Responsable", d.responsable.name) +
      row("Téléphone", d.responsable.phone) +
      row("E-mail", d.responsable.email) +
      (d.message ? row("Message", d.message) : "")
  );
}

async function envoyerPleinGaz(resend: Resend, raw: unknown) {
  const dates = pleinGazDates();
  const parsed = parseInscriptionPleinGaz(raw, dates.map((d) => d.iso));
  if (!parsed.ok) return { status: 422, body: { ok: false, errors: parsed.errors } };
  const d = parsed.data;
  if (d.website) return { status: 200, body: { ok: true } };
  const op = getOperation(PLEIN_GAZ_SLUG);
  const dateLabel = dates.find((x) => x.iso === d.date)?.label ?? d.date;
  const prenoms = d.pilotes.map((p) => p.prenom).join(" et ");

  await resend.emails.send({
    from: FROM, to: TO, bcc: BCC, replyTo: d.responsable.email,
    subject: `Inscription Trophée Plein Gaz · ${dateLabel} · ${prenoms} (${d.pilotes.length})`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">Nouvelle inscription au Trophée Plein Gaz</h2>
      <p style="margin:0 0 14px;color:#555">Reçue depuis le formulaire du site.</p>
      ${aFaire(d.responsable.name)}${recapPleinGaz(d, dateLabel)}`),
  });
  await resend.emails.send({
    from: FROM, to: d.responsable.email, replyTo: TO,
    subject: `${prenoms} : pré-inscription au Trophée Plein Gaz, ${dateLabel}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">C'est noté, ${esc(d.responsable.name)} !</h2>
      <p style="margin:0 0 18px;color:#555;line-height:1.55"><strong>${esc(prenoms)}</strong> ${d.pilotes.length > 1 ? "sont pré-inscrits" : "est pré-inscrit·e"} au Trophée Plein Gaz du <strong>${esc(dateLabel)}</strong>. ${delai}</p>
      ${recapPleinGaz(d, dateLabel)}
      ${encart(`<strong style="color:#111">Le format</strong> : ${esc(op?.facts.join(" · ") ?? "")}.<br><strong style="color:#111">Tarif</strong> : ${PLEIN_GAZ.prix}€ par pilote, réglé sur place le jour de la course. Aucun paiement en ligne.`)}`),
  });
  if (veutInfos(raw)) await ajouterContact(d.responsable.email, d.responsable.name, "plein-gaz");
  return { status: 200, body: { ok: true } };
}

/* ---------- 12 Heures ---------- */
function recapDouzeH(d: InscriptionDouzeH, dateLabel: string) {
  const autres = d.pilots.map((n, i) => row(`${i + 2}e pilote`, n || "à communiquer")).join("");
  return table(
    row("Course", `Les 12 Heures — ${dateLabel}, ${DOUZE_H.depart} → ${DOUZE_H.arrivee}`) +
      row("Équipe", `${d.team} — ${d.nbPilotes} pilotes`) +
      (d.profil ? row("Profil", d.profil) : "") +
      (d.societe ? row("Entreprise", d.societe) : "") +
      row("Tarif", `${prixEquipe()} l'équipe`) +
      row("Capitaine", d.captain.name) +
      row("Téléphone", d.captain.phone) +
      row("E-mail", d.captain.email) +
      autres +
      row("Accompagnants au repas", String(d.accompagnants)) +
      (d.message ? row("Message", d.message) : "")
  );
}

/** Encart acompte de l'e-mail au capitaine. Sans RIB configuré, le circuit le transmet lui-même. */
function encartAcompte(team: string) {
  const { DOUZE_H_TITULAIRE: titulaire, DOUZE_H_IBAN: iban, DOUZE_H_BIC: bic } = process.env;
  const virement = iban
    ? `<br>Titulaire : <strong style="color:#111">${esc(titulaire ?? "")}</strong><br>IBAN : <strong style="color:#111;white-space:nowrap">${esc(iban)}</strong><br>BIC : <strong style="color:#111">${esc(bic ?? "")}</strong><br>Référence à indiquer : <strong style="color:#111">12H ${esc(team)}</strong>`
    : ` Le circuit vous transmet le RIB en confirmant votre inscription.`;
  const avantLimite = new Date().toISOString().slice(0, 10) < DOUZE_H.remboursableAvant;
  const delai = avantLimite ? "avant le 19 novembre" : "dans les prochains jours";
  const remboursable =
    avantLimite
      ? `<br><br><strong style="color:#111">Votre acompte est remboursable :</strong> si vous annulez avant le 19 novembre, nous vous rendons les ${DOUZE_H.acompte} €.`
      : "";
  return encart(`<strong style="color:#111">Pour bloquer votre place</strong> : un acompte de ${DOUZE_H.acompte} €, à régler par virement ${delai}.${virement}<br><br>Le solde de ${soldeEquipe().toLocaleString("fr-FR").replace(/\s/g, " ")} € se règle sur place le jour de la course.${remboursable}<br><br><strong style="color:#111">Un pilote en moins n'est pas une annulation.</strong> Tant qu'au moins 2 pilotes de l'équipe sont là le jour J et règlent le solde, votre place est maintenue.`);
}

async function envoyerDouzeH(resend: Resend, raw: unknown) {
  const parsed = parseInscriptionDouzeH(raw);
  if (!parsed.ok) return { status: 422, body: { ok: false, errors: parsed.errors } };
  const d = parsed.data;
  if (d.website) return { status: 200, body: { ok: true } };
  const f = formatDate(DOUZE_H.date);
  const dateLabel = `${f.weekday} ${f.day} ${f.monthFull}`;

  await resend.emails.send({
    from: FROM, to: TO, bcc: BCC, replyTo: d.captain.email,
    subject: `Inscription 12 Heures · équipe ${d.team} (${d.nbPilotes} pilotes)${d.societe ? ` · ${d.societe}` : ""}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">Nouvelle équipe pour les 12 Heures</h2>
      <p style="margin:0 0 14px;color:#555">Reçue depuis le formulaire du site. Pensez à mettre à jour le compteur de places (lib/inscription-12h.ts) une fois l'équipe confirmée. Acompte de ${DOUZE_H.acompte} € en attente : le RIB part dans l'e-mail au capitaine.</p>
      ${aFaire(d.captain.name)}${recapDouzeH(d, dateLabel)}`),
  });
  await resend.emails.send({
    from: FROM, to: d.captain.email, replyTo: TO,
    subject: `Votre équipe est pré-inscrite aux 12 Heures — ${dateLabel}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">C'est noté, ${esc(d.captain.name)} !</h2>
      <p style="margin:0 0 18px;color:#555;line-height:1.55">Votre équipe <strong>${esc(d.team)}</strong> est pré-inscrite aux 12 Heures du <strong>${esc(dateLabel)}</strong>, organisées avec l'écurie Vortex. ${delai}</p>
      ${encartAcompte(d.team)}
      ${recapDouzeH(d, dateLabel)}
      ${encart(`<strong style="color:#111">Et ensuite</strong> : accueil des équipes à ${DOUZE_H.accueil}, essais et qualifications à ${DOUZE_H.essais}, départ à ${DOUZE_H.depart}. Repas du midi et du soir offerts aux pilotes. Une fiche équipage vous sera demandée : nombre de pilotes et d'accompagnants, pour préparer les bracelets et la restauration. Casque et combinaison disponibles sur place si besoin. Les noms des pilotes peuvent être complétés jusqu'au jour J.`)}`),
  });
  if (veutInfos(raw)) await ajouterContact(d.captain.email, d.captain.name, "12-heures");
  return { status: 200, body: { ok: true } };
}

/* ---------- Demande d'événement (anniversaire, EVG/EVJF, entreprise & CE) ---------- */
function recapEvenement(d: DemandeEvenement, formuleLabel: string, dateLabel: string) {
  return table(
    row("Événement", formuleLabel) +
      row("Date souhaitée", `${dateLabel}${d.flexible ? " (dates souples)" : ""}`) +
      row("Participants", String(d.participants)) +
      (d.age !== undefined ? row("Âge fêté", `${d.age} ans`) : "") +
      (d.societe ? row("Entreprise / CE", d.societe) : "") +
      row("Contact", d.contact.name) +
      row("Téléphone", d.contact.phone) +
      row("E-mail", d.contact.email) +
      (d.message ? row("Projet", d.message) : "")
  );
}

async function envoyerEvenement(resend: Resend, raw: unknown) {
  const parsed = parseDemandeEvenement(raw);
  if (!parsed.ok) return { status: 422, body: { ok: false, errors: parsed.errors } };
  const d = parsed.data;
  if (d.website) return { status: 200, body: { ok: true } };
  const formuleLabel = FORMULES.find((f) => f.id === d.formule)!.label;
  const f = formatDate(d.date);
  const dateLabel = `${f.weekday} ${f.day} ${f.monthFull}`;

  await resend.emails.send({
    from: FROM, to: TO, bcc: BCC, replyTo: d.contact.email,
    subject: `Demande ${formuleLabel} · ${dateLabel} · ${d.participants} pers. · ${d.contact.name}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">Nouvelle demande d'événement : ${esc(formuleLabel)}</h2>
      <p style="margin:0 0 14px;color:#555">Reçue depuis le formulaire de la page Événements.</p>
      <div style="margin:0 0 18px;padding:12px 14px;background:#fff1f1;border-left:4px solid #e3051b;font-size:15px;line-height:1.5;color:#111"><strong>À faire :</strong> rappeler ${esc(d.contact.name)} pour construire la formule — répondre à ce message suffit, il lui écrit directement.</div>
      ${recapEvenement(d, formuleLabel, dateLabel)}`),
  });
  await resend.emails.send({
    from: FROM, to: d.contact.email, replyTo: TO,
    subject: `Votre demande ${formuleLabel.toLowerCase()} chez MegaKart — ${dateLabel}`,
    html: shell(`<h2 style="margin:0 0 6px;font-size:22px">Demande bien reçue, ${esc(d.contact.name)} !</h2>
      <p style="margin:0 0 18px;color:#555;line-height:1.55">Merci pour votre demande (<strong>${esc(formuleLabel)}</strong>, ${esc(dateLabel)}). Le circuit revient vers vous <strong>sous 48 heures</strong>, par téléphone ou par e-mail, pour construire la formule avec vous. Si quelque chose change d'ici là, répondez simplement à ce message.</p>
      ${recapEvenement(d, formuleLabel, dateLabel)}
      ${encart(`<strong style="color:#111">Bon à savoir</strong> : casques fournis sur place, chaussures fermées type baskets obligatoires. Aucun paiement en ligne : la formule et le tarif sont confirmés avec le circuit.`)}`),
  });
  return { status: 200, body: { ok: true } };
}

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Requête illisible." } }, { status: 400 });
  }
  if (!process.env.RESEND_API_KEY) return NextResponse.json({ ok: false, reason: "mail" }, { status: 503 });
  const resend = new Resend(process.env.RESEND_API_KEY);
  const type = (raw as { type?: string })?.type ?? CENT_TOURS_SLUG;

  try {
    const r =
      type === COURSE_ENFANT_SLUG
        ? await envoyerEnfant(resend, raw)
        : type === DOUZE_H_SLUG
          ? await envoyerDouzeH(resend, raw)
          : type === PLEIN_GAZ_SLUG
            ? await envoyerPleinGaz(resend, raw)
            : type === EVENEMENT_SLUG
              ? await envoyerEvenement(resend, raw)
              : await envoyerCentTours(resend, raw);
    return NextResponse.json(r.body, { status: r.status });
  } catch (err) {
    console.error("[inscription] envoi impossible :", err);
    return NextResponse.json({ ok: false, reason: "mail" }, { status: 502 });
  }
}
