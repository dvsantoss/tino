import jwt from 'jsonwebtoken';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { signSessionToken, verifySessionToken } from '@modules/auth/auth.token.js';
import { env } from '@shared/config/env.js';

const USER_ID = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const OPTIONS = { algorithm: 'HS256', issuer: 'tino-api', subject: USER_ID, jwtid: 'x' } as const;

function base64url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

describe('auth.token', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('assina um token que a verificação aceita, com o usuário e um id de sessão', () => {
    const session = verifySessionToken(signSessionToken(USER_ID));

    expect(session.sub).toBe(USER_ID);
    expect(session.jti).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('gera um id de sessão diferente a cada token', () => {
    const first = verifySessionToken(signSessionToken(USER_ID));
    const second = verifySessionToken(signSessionToken(USER_ID));

    expect(first.jti).not.toBe(second.jti);
  });

  it('carrega só sub, jti, iss, iat e exp, com a validade de SESSION_TTL_SECONDS', () => {
    const payload = jwt.decode(signSessionToken(USER_ID), { complete: true });

    expect(payload?.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(Object.keys(payload?.payload ?? {}).sort()).toEqual(['exp', 'iat', 'iss', 'jti', 'sub']);
    expect(payload?.payload).toMatchObject({ iss: 'tino-api', sub: USER_ID });

    const { iat, exp } = payload?.payload as { iat: number; exp: number };
    expect(exp - iat).toBe(env.SESSION_TTL_SECONDS);
  });

  it('recusa token assinado com outro segredo', () => {
    const token = jwt.sign({}, 'outro-segredo-com-mais-de-32-caracteres!', OPTIONS);

    expect(() => verifySessionToken(token)).toThrow(jwt.JsonWebTokenError);
  });

  it('recusa token de outro emissor', () => {
    const token = jwt.sign({}, env.JWT_SECRET, { ...OPTIONS, issuer: 'outra-api' });

    expect(() => verifySessionToken(token)).toThrow(/issuer invalid/);
  });

  it('recusa outro algoritmo, mesmo com o segredo certo', () => {
    const token = jwt.sign({}, env.JWT_SECRET, { ...OPTIONS, algorithm: 'HS512' });

    expect(() => verifySessionToken(token)).toThrow(/invalid algorithm/);
  });

  it('recusa token sem assinatura (alg: none)', () => {
    const now = Math.floor(Date.now() / 1000);
    const token = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({
      sub: USER_ID,
      jti: 'x',
      iss: 'tino-api',
      iat: now,
      exp: now + 60,
    })}.`;

    expect(() => verifySessionToken(token)).toThrow(jwt.JsonWebTokenError);
  });

  it('recusa token expirado', () => {
    vi.useFakeTimers({ now: new Date('2026-12-09T12:00:00Z') });
    const token = signSessionToken(USER_ID);

    vi.setSystemTime(
      new Date('2026-12-09T12:00:00Z').getTime() + (env.SESSION_TTL_SECONDS + 1) * 1000,
    );

    expect(() => verifySessionToken(token)).toThrow(jwt.TokenExpiredError);
  });

  it('recusa token sem usuário', () => {
    const token = jwt.sign({}, env.JWT_SECRET, {
      algorithm: 'HS256',
      issuer: 'tino-api',
      jwtid: 'x',
    });

    expect(() => verifySessionToken(token)).toThrow('Token de sessão incompleto.');
  });
});
