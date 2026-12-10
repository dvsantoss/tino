import type { CookieOptions, Request } from 'express';

import { env } from '@shared/config/env.js';

export const SESSION_COOKIE = 'session';

// HttpOnly: o JavaScript da página não lê o token, então um XSS não consegue roubá-lo
export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: env.NODE_ENV === 'production',
    // O Express recebe em milissegundos e grava Max-Age em segundos
    maxAge: env.SESSION_TTL_SECONDS * 1000,
  };
}

// Lê o header Cookie direto, sem cookie-parser
export function readSessionCookie(req: Pick<Request, 'headers'>): string | undefined {
  for (const pair of req.headers.cookie?.split(';') ?? []) {
    const separator = pair.indexOf('=');
    if (separator === -1 || pair.slice(0, separator).trim() !== SESSION_COOKIE) continue;

    const value = pair.slice(separator + 1).trim();
    return value === '' ? undefined : value;
  }

  return undefined;
}
