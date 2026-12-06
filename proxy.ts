import { NextResponse, type NextRequest } from "next/server";

/**
 * Protection des routes privées.
 * Prototype : on vérifie la présence et le rôle du cookie de session de démo.
 * Production : vérifier ici un jeton signé (JWT / session serveur) et refuser
 * tout accès dont le rôle ou l'espace ne correspond pas à la route.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = request.cookies.get("ach_session")?.value;

  const needs = pathname.startsWith("/admin") ? "admin" : pathname.startsWith("/consultant") ? "consultant" : pathname.startsWith("/espace") ? "client" : null;
  if (!needs) return NextResponse.next();

  if (!role) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("suite", pathname);
    return NextResponse.redirect(url);
  }
  if (role !== needs) {
    const home = role === "admin" ? "/admin" : role === "consultant" ? "/consultant" : "/espace";
    return NextResponse.redirect(new URL(home, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/espace/:path*", "/consultant/:path*", "/admin/:path*"],
};
