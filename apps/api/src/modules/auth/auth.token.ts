import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';

import { env } from '@shared/config/env.js';

const ALGORITHM = 'HS256';
const ISSUER = 'tino-api';

export type SessionToken = { sub: string; jti: string; exp: number };

// Payload mínimo: quem é (sub) e qual sessão (jti); a validade vem só do expiresIn
export function signSessionToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: userId,
    jwtid: randomUUID(),
    expiresIn: env.SESSION_TTL_SECONDS,
  });
}

// Lança erro se a assinatura, o algoritmo, o emissor ou a validade não baterem
export function verifySessionToken(token: string): SessionToken {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: [ALGORITHM],
    issuer: ISSUER,
  });

  if (
    typeof payload === 'string' ||
    typeof payload.sub !== 'string' ||
    typeof payload.jti !== 'string' ||
    typeof payload.exp !== 'number'
  ) {
    throw new jwt.JsonWebTokenError('Token de sessão incompleto.');
  }

  return { sub: payload.sub, jti: payload.jti, exp: payload.exp };
}
