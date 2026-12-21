"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import RangeeDefilante from "@/components/system/RangeeDefilante";
import type { PostInsta } from "@/lib/instagram";

/* Pastilles du fil Instagram : carrousel (deux feuilles) et vidéo (lecture). */
const CARROUSEL = "M8 2h11a3 3 0 0 1 3 3v11h-2.5V5a.5.5 0 0 0-.5-.5H8V2zM5 7h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z";
const VIDEO = "M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z";
/** Images chargées au-delà de la dernière carte visible. */
const AVANCE = 3;

/** L'année ne s'écrit que si ce n'est pas celle du post le plus récent. */
const jour = (d: string, annee: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    ...(d.startsWith(annee) ? {} : { year: "numeric" }),
  });

/**
 * Tout le fil, sans tout charger : les cartes existent (on défile d'une traite, sans
 * butée), mais une image n'est demandée que si elle est visible ou à moins de
 * AVANCE cartes. Une image déjà demandée reste en place au retour en arrière.
 */
export default function FilInstagram({ premiers }: { premiers: PostInsta[] }) {
  const [posts, setPosts] = useState(premiers);
  const [vus, setVus] = useState<ReadonlySet<number>>(new Set());
  const repere = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rangee = repere.current?.querySelector<HTMLElement>("[data-rangee]");
    if (!rangee) return;
    let raf = 0;
    let demande = false;

    const mesurer = () => {
      raf = 0;
      const carte = rangee.firstElementChild as HTMLElement | null;
      if (!carte) return;
      const pas = carte.offsetWidth + (parseFloat(getComputedStyle(rangee).columnGap) || 0);
      const debut = Math.max(0, Math.floor(rangee.scrollLeft / pas) - 1);
      const fin = Math.floor((rangee.scrollLeft + rangee.clientWidth) / pas) + AVANCE;
      setVus((avant) => {
        const suite = new Set(avant);
        for (let i = debut; i <= fin; i++) suite.add(i);
        return suite.size === avant.size ? avant : suite;
      });
    };
    const defiler = () => {
      if (!raf) raf = requestAnimationFrame(mesurer);
      if (!demande) {
        demande = true;
        fetch("/api/instagram")
          .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
          .then((suite: PostInsta[]) => setPosts((p) => [...p, ...suite.filter((s) => !p.some((x) => x.id === s.id))]))
          .catch(() => { demande = false; }); // réseau coupé : on réessaie au prochain défilement
      }
    };

    // Rien n'est chargé tant que la section n'approche pas de l'écran.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      mesurer();
    }, { rootMargin: "600px 0px" });
    io.observe(rangee);
    rangee.addEventListener("scroll", defiler, { passive: true });
    window.addEventListener("resize", mesurer);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      rangee.removeEventListener("scroll", defiler);
      window.removeEventListener("resize", mesurer);
    };
  }, []);

  const annee = premiers[0]?.date.slice(0, 4) ?? "";
  return (
    <div ref={repere}>
      <RangeeDefilante id="instagram" label="Posts Instagram">
        {posts.map((p, i) => {
          const trace = p.video ? VIDEO : p.n > 1 ? CARROUSEL : null;
          return (
            <a key={p.id} href={p.lien} target="_blank" rel="noopener noreferrer" className="group block">
              <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-asphalt-2">
                {vus.has(i) && (
                  <Image
                    src={p.image}
                    alt=""
                    fill
                    loading="eager"
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 60vw, 85vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                )}
                {trace && (
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute right-4 top-4 h-6 w-6 text-white drop-shadow-[0_1px_4px_rgb(0_0_0/0.7)]">
                    <path d={trace} fill="currentColor" />
                  </svg>
                )}
              </span>
              <span className="mt-4 block text-base text-chalk-60">{jour(p.date, annee)}</span>
              <span className="mt-1 line-clamp-2 text-lg font-semibold leading-snug text-chalk">
                {p.titre || "Voir le post"}
              </span>
            </a>
          );
        })}
      </RangeeDefilante>
    </div>
  );
}
