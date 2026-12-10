import type { RequestHandler, Response } from 'express';

import {
  readSessionCookie,
  SESSION_COOKIE,
  sessionCookieOptions,
} from '@modules/auth/auth.cookie.js';
import { isSessionRevoked } from '@modules/auth/auth.revocation.js';
import { verifySessionToken, type SessionToken } from '@modules/auth/auth.token.js';
import { UnauthorizedError } from '@shared/errors/http-error.js';

export const SESSION_MESSAGES = {
  missing: 'Sessão não encontrada',
  invalid: 'Sessão inválida ou expirada',
  revoked: 'Sessão encerrada',
} as const;

// Cookie morto apagado: sem ele, o proxy do web volta a barrar a pessoa já no servidor
export function rejectSessionCookie(res: Response, message: string): never {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
  throw new UnauthorizedError(message);
}

// Responde "o token é legítimo, está válido e não foi encerrado?" e grava req.session
export const authGuard: RequestHandler = async (req, res, next) => {
  const token = readSessionCookie(req);
  if (!token) throw new UnauthorizedError(SESSION_MESSAGES.missing);

  let session: SessionToken;
  try {
    session = verifySessionToken(token);
  } catch {
    rejectSessionCookie(res, SESSION_MESSAGES.invalid);
  }

  // Fora do try, para o catch não trocar a mensagem
  if (await isSessionRevoked(session.jti)) rejectSessionCookie(res, SESSION_MESSAGES.revoked);

  req.session = session;
  next();
};
