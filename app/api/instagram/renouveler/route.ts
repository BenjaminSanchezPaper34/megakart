import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { FICHIER_JETON, jetonInstagram } from "@/lib/instagram";

export const dynamic = "force-dynamic";

/**
 * Prolonge l'autorisation Instagram de 60 jours, le 1er et le 15 du mois (vercel.json).
 * Vercel envoie CRON_SECRET en en-tête. Tout échec répond 500 pour se voir dans les journaux.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ erreur: "Non autorisé" }, { status: 401 });
  }
  const jeton = await jetonInstagram();
  if (!jeton) return NextResponse.json({ erreur: "Jeton absent" }, { status: 500 });
  const q = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: jeton });
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?${q}`, { cache: "no-store" });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d?.access_token) {
    console.error("Instagram : renouvellement refusé", r.status, d?.error?.message ?? "");
    return NextResponse.json({ erreur: "Renouvellement refusé" }, { status: 500 });
  }
  await put(FICHIER_JETON, d.access_token, { access: "private", allowOverwrite: true, contentType: "text/plain" });
  return NextResponse.json({ ok: true, jours: Math.round(d.expires_in / 86400) });
}
