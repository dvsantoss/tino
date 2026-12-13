import { BUDGET_MESSAGES, TRANSACTION_MESSAGES, toMonthKey, today } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `dashboard-${crypto.randomUUID()}@test.local`;

describe('GET /dashboard/overview', () => {
  let server: TestServer;
  let userId: string;
  let accountId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    accountId = (
      await prisma.account.create({
        data: { userId, name: 'Corrente', type: 'CHECKING', initialBalance: 100000 },
      })
    ).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  function request(path: string) {
    return fetch(`${server.baseUrl}${path}`, { headers: { cookie: sessionCookie(userId) } });
  }

  it('devolve o saldo, os fluxos e o histórico do mês', async () => {
    const month = toMonthKey(today());

    const response = await request(`/dashboard/overview?month=${month}&accounts=${accountId}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      month,
      today: today(),
      accountIds: [accountId],
      filtered: true,
      hasTransactions: false,
      balance: { start: 100000, end: 100000 },
      income: 0,
      expense: 0,
      history: expect.any(Array) as unknown,
    });
  });

  it.each(['2026-13', ''])('recusa o mês "%s"', async (month) => {
    const response = await request(`/dashboard/overview?month=${month}`);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.monthInvalid });
  });

  it('recusa conta malformada', async () => {
    const response = await request('/dashboard/overview?month=2026-11&accounts=abc');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: TRANSACTION_MESSAGES.filtersInvalid });
  });

  it('responde 401 sem sessão', async () => {
    const response = await fetch(`${server.baseUrl}/dashboard/overview?month=2026-11`);

    expect(response.status).toBe(401);
  });
});
