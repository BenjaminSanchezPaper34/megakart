import { sourceImage } from "@/lib/instagram";

/**
 * Couverture d'un post récent, servie depuis notre domaine : le navigateur du visiteur
 * ne parle jamais à Instagram. Seuls les posts du fil sont servis (pas un relais ouvert).
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const source = await sourceImage((await params).id);
  if (!source) return new Response("Introuvable", { status: 404 });
  const r = await fetch(source, { cache: "no-store" }).catch(() => null);
  const type = r?.headers.get("content-type") ?? "";
  if (!r?.ok || !type.startsWith("image/")) return new Response("Indisponible", { status: 502 });
  return new Response(r.body, {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400, s-maxage=31536000" },
  });
}
