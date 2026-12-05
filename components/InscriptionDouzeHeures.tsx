"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { CaseInfos } from "@/components/CaseInfos";
import { provenance } from "@/lib/provenance";
import { track } from "@vercel/analytics/react";
import { SITE } from "@/lib/site";
import { DOUZE_H, PROFILS } from "@/lib/inscription-12h";

/**
 * Formulaire d'inscription d'une équipe aux 12 Heures.
 * Même mécanique que les 100 Tours (validation dans lib/inscription-12h.ts,
 * envoi par /api/inscription), avec trois différences voulues :
 * - 2 à 6 pilotes, choisis par des pastilles ;
 * - les coéquipiers sont facultatifs (une entreprise ne les connaît pas
 *   forcément deux mois avant) ;
 * - un profil d'équipe, et le nom de la société quand c'est une entreprise.
 */
type Status = "idle" | "sending" | "sent" | "error";

const INPUT =
  "w-full border border-white/10 bg-asphalt-3 px-4 py-3 text-base text-chalk placeholder:text-chalk-60/60 transition-colors focus:border-race focus:outline-none aria-[invalid=true]:border-race";

const PASTILLE = (active: boolean) =>
  `flex min-h-12 cursor-pointer items-center justify-center border px-4 py-3 transition-colors ${
    active ? "border-race bg-race/10 text-chalk" : "border-white/10 bg-asphalt-3 text-chalk-60 hover:border-white/25"
  }`;

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="display mb-2 block text-lg text-chalk">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-sm text-chalk-60">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-race">
          {error}
        </p>
      )}
    </div>
  );
}

export default function InscriptionDouzeHeures({ dateLabel }: { dateLabel: string }) {
  const tailles = Array.from({ length: DOUZE_H.pilotesMax - DOUZE_H.pilotesMin + 1 }, (_, i) => DOUZE_H.pilotesMin + i);

  const [team, setTeam] = useState("");
  const [profil, setProfil] = useState("");
  const [societe, setSociete] = useState("");
  const [nbPilotes, setNbPilotes] = useState(4);
  const [captain, setCaptain] = useState({ name: "", phone: "", email: "" });
  const [pilots, setPilots] = useState<string[]>(Array(DOUZE_H.pilotesMax - 1).fill(""));
  const [accompagnants, setAccompagnants] = useState(0);
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [infos, setInfos] = useState(true); // prochaines courses (lib/contacts.ts)
  const [website, setWebsite] = useState(""); // piège à robots
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const entreprise = profil === PROFILS[1];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrors({});
    try {
      const res = await fetch("/api/inscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "12-heures",
          team,
          profil,
          societe: entreprise ? societe : "",
          nbPilotes,
          captain,
          pilots: pilots.slice(0, nbPilotes - 1),
          accompagnants,
          message,
          consent,
          infos,
          website,
        }),
      });
      const json = (await res.json()) as { ok: boolean; errors?: Record<string, string> };
      if (json.ok) {
        setStatus("sent");
        track("inscription", { course: "12-heures", pilotes: nbPilotes, profil: profil || "non précisé", source: provenance()?.source ?? "direct", campagne: provenance()?.campagne ?? "" });
        return;
      }
      if (json.errors) setErrors(json.errors);
      setStatus(json.errors ? "idle" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="card p-6 md:p-8" role="status">
        <span className="checker-sm block h-4 w-8 opacity-60" aria-hidden="true" />
        <h2 className="display mt-4 text-3xl text-chalk">
          Équipe <span className="text-race">{team}</span>, vous êtes sur la grille.
        </h2>
        <p className="mt-4 text-base leading-relaxed text-chalk-60">
          Un récapitulatif part à l&rsquo;instant sur <strong className="text-chalk">{captain.email}</strong>. Le circuit
          revient vers vous sous 48 heures pour confirmer votre place aux 12 Heures du {dateLabel}. Pour bloquer la place,
          un acompte de {DOUZE_H.acompte} € par virement : le RIB est dans l&rsquo;e-mail. Une fiche équipage vous sera demandée : nombre de pilotes et d&rsquo;accompagnants, pour préparer les bracelets et la restauration. Une question d&rsquo;ici là ? Le {SITE.phone} répond aux heures d&rsquo;ouverture.
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          <Link href="/agenda" className="btn btn-ghost">
            Retour à l&rsquo;agenda
          </Link>
          <Link href="/live" className="btn btn-ghost">
            Le chrono en direct
          </Link>
        </div>
      </div>
    );
  }

  const disabled = status === "sending";

  return (
    <form onSubmit={submit} noValidate className="card relative flex flex-col gap-8 p-6 md:p-8">
      {/* Équipe */}
      <Field id="team" label="Nom de l'équipe" error={errors.team} hint="C'est ce nom qui s'affichera au chrono pendant 12 heures.">
        <input
          id="team"
          className={INPUT}
          value={team}
          onChange={(e) => setTeam(e.target.value)}
          autoComplete="organization"
          maxLength={80}
          aria-invalid={Boolean(errors.team)}
          disabled={disabled}
        />
      </Field>

      {/* Profil */}
      <fieldset>
        <legend className="display mb-3 text-lg text-chalk">Vous venez…</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {PROFILS.map((p) => (
            <label key={p} className={PASTILLE(profil === p)}>
              <input
                type="radio"
                name="profil"
                value={p}
                checked={profil === p}
                onChange={() => setProfil(p)}
                className="sr-only"
                disabled={disabled}
              />
              <span className="text-center text-base">{p}</span>
            </label>
          ))}
        </div>
        {entreprise && (
          <div className="mt-5">
            <Field id="societe" label="Nom de l'entreprise" error={errors.societe} hint="Pour établir la facture au bon nom.">
              <input
                id="societe"
                className={INPUT}
                value={societe}
                onChange={(e) => setSociete(e.target.value)}
                autoComplete="organization"
                maxLength={120}
                aria-invalid={Boolean(errors.societe)}
                disabled={disabled}
              />
            </Field>
          </div>
        )}
      </fieldset>

      {/* Nombre de pilotes */}
      <fieldset>
        <legend className="display mb-3 text-lg text-chalk">Combien de pilotes ?</legend>
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {tailles.map((n) => (
            <label key={n} className={PASTILLE(nbPilotes === n)}>
              <input
                type="radio"
                name="nbPilotes"
                value={n}
                checked={nbPilotes === n}
                onChange={() => setNbPilotes(n)}
                className="sr-only"
                disabled={disabled}
              />
              <span className="display text-2xl">{n}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-chalk-60">
          Capitaine compris. Le tarif est le même quelle que soit la taille de l&rsquo;équipe : plus vous êtes, plus les
          relais sont courts.
        </p>
      </fieldset>

      {/* Capitaine */}
      <fieldset className="flex flex-col gap-5">
        <legend className="display mb-1 text-lg text-chalk">
          Le capitaine <span className="text-chalk-60">— 1er pilote et contact de l&rsquo;équipe</span>
        </legend>
        <Field id="captain-name" label="Nom et prénom" error={errors["captain.name"]}>
          <input
            id="captain-name"
            className={INPUT}
            value={captain.name}
            onChange={(e) => setCaptain({ ...captain, name: e.target.value })}
            autoComplete="name"
            maxLength={80}
            aria-invalid={Boolean(errors["captain.name"])}
            disabled={disabled}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="captain-phone" label="Téléphone" error={errors["captain.phone"]}>
            <input
              id="captain-phone"
              type="tel"
              className={INPUT}
              value={captain.phone}
              onChange={(e) => setCaptain({ ...captain, phone: e.target.value })}
              autoComplete="tel"
              inputMode="tel"
              maxLength={30}
              aria-invalid={Boolean(errors["captain.phone"])}
              disabled={disabled}
            />
          </Field>
          <Field id="captain-email" label="E-mail" error={errors["captain.email"]}>
            <input
              id="captain-email"
              type="email"
              className={INPUT}
              value={captain.email}
              onChange={(e) => setCaptain({ ...captain, email: e.target.value })}
              autoComplete="email"
              inputMode="email"
              maxLength={120}
              aria-invalid={Boolean(errors["captain.email"])}
              disabled={disabled}
            />
          </Field>
        </div>
      </fieldset>

      {/* Coéquipiers — facultatifs */}
      <fieldset className="flex flex-col gap-5">
        <legend className="display mb-1 text-lg text-chalk">
          Les coéquipiers <span className="text-chalk-60">— facultatif, à compléter plus tard si besoin</span>
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: nbPilotes - 1 }, (_, i) => (
            <Field key={i} id={`pilot-${i}`} label={`${i + 2}e pilote`}>
              <input
                id={`pilot-${i}`}
                className={INPUT}
                value={pilots[i] ?? ""}
                placeholder="Nom et prénom"
                onChange={(e) => {
                  const next = [...pilots];
                  next[i] = e.target.value;
                  setPilots(next);
                }}
                maxLength={80}
                disabled={disabled}
              />
            </Field>
          ))}
        </div>
      </fieldset>

      {/* Accompagnants */}
      <Field
        id="accompagnants"
        label="Accompagnants qui mangeront sur place"
        hint={
          DOUZE_H.repasAccompagnant
            ? `Accompagnants : ${DOUZE_H.repasAccompagnant} € par personne (repas du midi et du soir, accès à l'espace chauffé). Repas du midi et du soir offerts aux pilotes.`
            : "Repas du midi et du soir offerts aux pilotes ; celui des accompagnants est en supplément, tarif communiqué à la confirmation."
        }
      >
        <input
          id="accompagnants"
          type="number"
          min={0}
          max={30}
          inputMode="numeric"
          className={`${INPUT} max-w-40`}
          value={accompagnants}
          onChange={(e) => setAccompagnants(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
          disabled={disabled}
        />
      </Field>

      <Field id="message" label="Un mot pour les organisateurs" hint="Facultatif — niveau de l'équipe, contraintes, questions…">
        <textarea
          id="message"
          className={`${INPUT} min-h-28 resize-y`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1500}
          disabled={disabled}
        />
      </Field>

      {/* Piège à robots : invisible, ne doit jamais être rempli. */}
      <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="website">Site web</label>
        <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {/* Consentement */}
      <div>
        <label className="flex cursor-pointer items-start gap-3 text-base leading-relaxed text-chalk-60">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1.5 size-4 shrink-0 accent-[var(--color-race)]"
            aria-invalid={Boolean(errors.consent)}
            disabled={disabled}
          />
          <span>
            J&rsquo;accepte que ces informations soient transmises au circuit MegaKart pour traiter
            l&rsquo;inscription de mon équipe.{" "}
            <Link href="/confidentialite" className="link-under text-chalk">
              Comment elles sont utilisées
            </Link>
            .
          </span>
        </label>
        {errors.consent && (
          <p role="alert" className="mt-1.5 text-sm font-medium text-race">
            {errors.consent}
          </p>
        )}
      </div>

      <CaseInfos checked={infos} onChange={setInfos} disabled={disabled} />

      {status === "error" && (
        <p role="alert" className="border border-race/40 bg-race/10 px-4 py-3 text-base leading-relaxed text-chalk">
          L&rsquo;envoi n&rsquo;a pas abouti. Le plus simple : appelez le{" "}
          <a href={SITE.phoneHref} className="link-under font-semibold">
            {SITE.phone}
          </a>{" "}
          ou écrivez à{" "}
          <a href={`mailto:${SITE.email}`} className="link-under font-semibold">
            {SITE.email}
          </a>
          .
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-race" disabled={disabled}>
          {disabled ? "Envoi…" : "Inscrire l'équipe"}
        </button>
        <p className="text-sm text-chalk-60">Acompte de {DOUZE_H.acompte} € par virement, solde sur place. Le RIB arrive par e-mail.</p>
      </div>
    </form>
  );
}
