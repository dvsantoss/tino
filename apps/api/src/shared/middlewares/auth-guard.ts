import type { RequestHandler } from 'express';

import { readSessionCookie } from '@modules/auth/auth.cookie.js';
import { isSessionRevoked } from '@modules/auth/auth.revocation.js';
import { verifySessionToken, type SessionToken } from '@modules/auth/auth.token.js';
import { UnauthorizedError } from '@shared/errors/http-error.js';

export const SESSION_MESSAGES = {
  missing: 'Sessão não encontrada',
  invalid: 'Sessão inválida ou expirada',
  revoked: 'Sessão encerrada',
} as const;

// Responde "o token é legítimo, está válido e não foi encerrado?" e grava req.session
export const authGuard: RequestHandler = async (req, _res, next) => {
  const token = readSessionCookie(req);
  if (!token) throw new UnauthorizedError(SESSION_MESSAGES.missing);

  let session: SessionToken;
  try {
    session = verifySessionToken(token);
  } catch {
    throw new UnauthorizedError(SESSION_MESSAGES.invalid);
  }

  // Fora do try, para o catch não trocar a mensagem
  if (await isSessionRevoked(session.jti)) throw new UnauthorizedError(SESSION_MESSAGES.revoked);

  req.session = session;
  next();
};
