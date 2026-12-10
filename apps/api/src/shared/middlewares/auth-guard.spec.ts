import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import express from 'express';
import jwt from 'jsonwebtoken';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { revokeSession } from '@modules/auth/auth.revocation.js';
import { signSessionToken, verifySessionToken } from '@modules/auth/auth.token.js';
import { env } from '@shared/config/env.js';
import { prisma } from '@shared/database/prisma.js';
import { authGuard, SESSION_MESSAGES } from '@shared/middlewares/auth-guard.js';
import { errorHandler } from '@shared/middlewares/error-handler.js';

const USER_ID = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const jtis: string[] = [];

describe('authGuard', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.get('/private', authGuard, (req, res) => {
      res.json({ session: req.session });
    });
    app.use(errorHandler);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await prisma.revokedSession.deleteMany({ where: { jti: { in: jtis } } });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  function get(cookie?: string) {
    return fetch(`${baseUrl}/private`, { headers: cookie ? { cookie } : {} });
  }

  async function expectUnauthorized(response: Response, message: string) {
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message });
  }

  function clearedCookie(response: Response) {
    return response.headers.get('set-cookie')?.startsWith('session=;') ?? false;
  }

  it('recusa a requisição sem cookie de sessão', async () => {
    await expectUnauthorized(await get(), SESSION_MESSAGES.missing);
    await expectUnauthorized(await get('outro=1'), SESSION_MESSAGES.missing);
  });

  it('não mexe nos cookies quando não há sessão', async () => {
    expect((await get()).headers.get('set-cookie')).toBeNull();
  });

  it('apaga o cookie de uma sessão inválida ou encerrada', async () => {
    const token = signSessionToken(USER_ID);
    const session = verifySessionToken(token);
    jtis.push(session.jti);
    await revokeSession(session);

    expect(clearedCookie(await get('session=nao-e-um-jwt'))).toBe(true);
    expect(clearedCookie(await get(`session=${token}`))).toBe(true);
  });

  it('recusa um token adulterado ou assinado com outro segredo', async () => {
    const forged = jwt.sign({}, 'outro-segredo-com-mais-de-32-caracteres!!', {
      algorithm: 'HS256',
      issuer: 'tino-api',
      subject: USER_ID,
      jwtid: crypto.randomUUID(),
    });

    await expectUnauthorized(await get('session=nao-e-um-jwt'), SESSION_MESSAGES.invalid);
    await expectUnauthorized(await get(`session=${forged}`), SESSION_MESSAGES.invalid);
  });

  it('recusa um token expirado', async () => {
    const expired = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 10 }, env.JWT_SECRET, {
      algorithm: 'HS256',
      issuer: 'tino-api',
      subject: USER_ID,
      jwtid: crypto.randomUUID(),
    });

    await expectUnauthorized(await get(`session=${expired}`), SESSION_MESSAGES.invalid);
  });

  it('recusa uma sessão encerrada, mesmo antes de expirar', async () => {
    const token = signSessionToken(USER_ID);
    const session = verifySessionToken(token);
    jtis.push(session.jti);

    await revokeSession(session);

    await expectUnauthorized(await get(`session=${token}`), SESSION_MESSAGES.revoked);
  });

  it('deixa passar uma sessão válida e grava os dados dela na requisição', async () => {
    const token = signSessionToken(USER_ID);

    const response = await get(`outro=1; session=${token}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ session: verifySessionToken(token) });
  });
});
