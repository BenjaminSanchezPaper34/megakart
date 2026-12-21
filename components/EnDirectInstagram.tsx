import FilInstagram from "@/components/FilInstagram";
import SectionHeader from "@/components/system/SectionHeader";
import { filInstagram, PREMIERS } from "@/lib/instagram";
import { SITE } from "@/lib/site";

/**
 * « En direct du paddock » : le fil Instagram tel quel, du plus récent au tout premier
 * post. Toute la carte ouvre le post. Aucun texte à écrire ni à tenir à jour ici.
 */
export default async function EnDirectInstagram() {
  const posts = await filInstagram();
  if (!posts.length) return null;
  return (
    <section id="instagram" className="scroll-mt-24 overflow-hidden py-(--section-y)">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeader
          line1="En direct"
          line2="du paddock."
          subtitle={
            <>
              Nos derniers posts Instagram,{" "}
              <a href={SITE.social.instagram} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                @karting_megakart
              </a>
            </>
          }
        />
        <div className="mt-(--section-gap)">
          <FilInstagram premiers={posts.slice(0, PREMIERS)} />
        </div>
      </div>
    </section>
  );
}
