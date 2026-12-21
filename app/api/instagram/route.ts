import { NextResponse } from "next/server";
import { filInstagram, PREMIERS } from "@/lib/instagram";

export const revalidate = 3600;

/** La suite du fil (textes et adresses d'images seulement, pas les images). */
export async function GET() {
  return NextResponse.json((await filInstagram()).slice(PREMIERS));
}
