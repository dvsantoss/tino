import { NextResponse, type NextRequest } from 'next/server';

import { buildLoginUrl } from '@/shared/lib/return-to';

const SESSION_COOKIE = 'session';

// Só confere se o cookie existe: o segredo do token fica na API, que é quem valida
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(buildLoginUrl(`${pathname}${search}`), request.url));
}

// Fora: a API (/api), arquivos do Next, ícones, manifest e as telas de entrada
export const config = {
  matcher: [
    '/((?!api/|_next/static|_next/image|icons/|favicon\\.ico|icon\\.svg|apple-icon\\.png|manifest\\.webmanifest|entrar|criar-conta).*)',
  ],
};
