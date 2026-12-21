import "server-only";
import { get } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import copie from "@/lib/instagram.json";

export type PostInsta = { id: string; lien: string; date: string; video: boolean; n: number; titre: string; image: string };
/** `source` : adresse Instagram de l'image, temporaire et jamais envoyée au navigateur. */
type PostServeur = PostInsta & { source?: string };

/** Posts envoyés avec la page ; tout le reste du fil arrive quand on commence à le faire défiler. */
export const PREMIERS = 8;
/** Jeton renouvelé par /api/instagram/renouveler, rangé dans un espace privé. */
export const FICHIER_JETON = "instagram/jeton.txt";

export async function jetonInstagram(): Promise<string | undefined> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const r = await get(FICHIER_JETON, { access: "private", useCache: false });
      if (r?.statusCode === 200) return (await new Response(r.stream).text()).trim();
    } catch (e) {
      console.error("Instagram : jeton renouvelé illisible, on prend celui d'origine", e instanceof Error ? e.message : "");
    }
  }
  return process.env.INSTAGRAM_ACCESS_TOKEN;
}

/** Première ligne de la légende, sans émojis, hashtags ni tiret cadratin. */
export function premiereLigne(legende = ""): string {
  for (const ligne of legende.split("\n")) {
    const t = ligne
      .replace(/\s*#\S+/g, "")
      .replace(/\s*[\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\u{1F000}-\u{1FAFF}]+/gu, " ")
      .replace(/\s*\u2014\s*/g, ", ")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (/[\p{L}\p{N}]/u.test(t)) return t.slice(0, 160);
  }
  return "";
}

type Media = {
  id: string; caption?: string; media_type: string; permalink: string; timestamp: string;
  media_url?: string; thumbnail_url?: string; children?: { data: unknown[] };
};

const CHAMPS = "id,caption,media_type,permalink,timestamp,media_url,thumbnail_url,children{id}";
/** Images déjà copiées chez nous : adresse fixe, rien à redemander à Instagram. */
const COPIES = new Map(copie.map((p) => [p.id, p.image]));

/** Lit tout le fil, page par page. Une erreur remonte : la dernière version en cache reste alors servie. */
const lire = unstable_cache(
  async (): Promise<PostServeur[]> => {
    const jeton = await jetonInstagram();
    if (!jeton) throw new Error("jeton absent");
    const medias: Media[] = [];
    let apres = "";
    for (let page = 0; page < 20; page++) {
      const q = new URLSearchParams({ fields: CHAMPS, limit: "100", access_token: jeton, ...(apres && { after: apres }) });
      const r = await fetch(`https://graph.instagram.com/me/media?${q}`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`réponse ${r.status}`);
      const d = await r.json();
      medias.push(...d.data);
      apres = d.paging?.next ? d.paging.cursors.after : "";
      if (!apres) break;
    }
    if (!medias.length) throw new Error("fil vide");
    return medias.map((m) => ({
      id: m.id,
      lien: m.permalink,
      date: m.timestamp.slice(0, 10),
      video: m.media_type === "VIDEO",
      n: m.children?.data.length || 1,
      titre: premiereLigne(m.caption),
      image: COPIES.get(m.id) ?? `/api/instagram/image/${m.id}`,
      source: COPIES.has(m.id) ? undefined : m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url,
    }));
  },
  ["fil-instagram"],
  { revalidate: 3600 },
);

async function filServeur(): Promise<PostServeur[]> {
  try {
    return await lire();
  } catch (e) {
    console.error("Instagram : fil indisponible, copie du 21/12/2026 servie.", e instanceof Error ? e.message : "");
    return copie;
  }
}

/** Fil complet, du plus récent au plus ancien, relu toutes les heures. */
export async function filInstagram(): Promise<PostInsta[]> {
  return (await filServeur()).map(({ source: _source, ...p }) => p);
}

export async function sourceImage(id: string) {
  return (await filServeur()).find((p) => p.id === id)?.source;
}
