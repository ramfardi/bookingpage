import { NextResponse, type NextRequest } from "next/server";

/*
 * Page language for the translated marketing pages, so the root layout
 * can render <html lang="fr"> (and dir="rtl" for Arabic) instead of "en".
 * Search engines (Bing in particular), screen readers and the browser's
 * translate prompt read the <html> tag, not an inner <div lang>.
 *
 * Runs only on the translated paths (matcher below); every other page
 * skips it. The root layout reads the header (app/layout.tsx).
 */

const LANGS: [prefix: string, lang: string][] = [
  ["/pet-grooming/es", "es"],
  ["/fr", "fr"],
  ["/es", "es"],
  ["/ar", "ar"],
];

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const lang = LANGS.find(([p]) => path === p || path.startsWith(`${p}/`))?.[1];
  if (!lang) return NextResponse.next();
  const headers = new Headers(req.headers);
  headers.set("x-page-lang", lang);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/fr/:path*", "/es/:path*", "/ar/:path*", "/pet-grooming/es/:path*"],
};
