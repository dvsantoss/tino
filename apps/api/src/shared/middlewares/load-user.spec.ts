import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import express, { type Request, type Response } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { SESSION_MESSAGES } from '@shared/middlewares/auth-guard.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { errorHandler } from '@shared/middlewares/error-handler.js';
import { sessionCookie } from '@shared/testing/session.js';

const email = `load-user-${crypto.randomUUID()}@test.local`;

describe('authenticate (authGuard + loadUser)', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.get('/private', authenticate, (req: Request, res: Response) => {
      res.json({ userId: req.userId });
    });
    app.use(errorHandler);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  function get(cookie: string) {
    return fetch(`${baseUrl}/private`, { headers: { cookie } });
  }

  it('grava em req.userId o usuário da sessão', async () => {
    const user = await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } });

    const response = await get(sessionCookie(user.id));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ userId: user.id });
  });

  it('recusa a sessão de um usuário apagado e apaga o cookie', async () => {
    const user = await prisma.user.create({
      data: { name: 'Bia', email: `apagado-${email}`, passwordHash: 'x' },
    });
    const cookie = sessionCookie(user.id);
    await prisma.user.delete({ where: { id: user.id } });

    const response = await get(cookie);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: SESSION_MESSAGES.invalid });
    expect(response.headers.get('set-cookie')).toMatch(/^session=;/);
  });
});
