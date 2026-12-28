import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Proxy (antigo "middleware"): roda ANTES de cada página protegida.
 *
 * Ele só olha se EXISTE um cookie de sessão. É uma checagem rápida
 * e "otimista", para mandar visitantes para o login sem nem carregar
 * a página. A checagem de verdade (a sessão é válida? a pessoa é do
 * grupo?) acontece na DAL (src/lib/dal.ts), perto dos dados.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const loginUrl = new URL("/entrar", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/grupos/:path*", "/convite/:path*"],
};
