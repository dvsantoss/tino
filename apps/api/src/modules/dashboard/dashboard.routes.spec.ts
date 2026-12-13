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

describe('GET /dashboard/trends', () => {
  const trendsEmail = `dashboard-trends-${crypto.randomUUID()}@test.local`;
  let server: TestServer;
  let userId: string;
  let accountId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (
      await prisma.user.create({ data: { name: 'Ana', email: trendsEmail, passwordHash: 'x' } })
    ).id;
    accountId = (
      await prisma.account.create({
        data: { userId, name: 'Corrente', type: 'CHECKING', initialBalance: 100000 },
      })
    ).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: trendsEmail } });
  });

  afterAll(async () => {
    await server.close();
  });

  function request(path: string) {
    return fetch(`${server.baseUrl}${path}`, { headers: { cookie: sessionCookie(userId) } });
  }

  it('devolve os 12 meses, as categorias e as despesas', async () => {
    const month = toMonthKey(today());

    const response = await request(`/dashboard/trends?month=${month}&accounts=${accountId}`);
    const body = (await response.json()) as { months: unknown[] };

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ month, today: today(), categories: [], expenses: [] });
    expect(body.months).toHaveLength(12);
    expect(body.months.at(-1)).toEqual({ month, income: 0, expense: 0, balance: 100000 });
  });

  it('recusa mês inválido e conta malformada', async () => {
    const badMonth = await request('/dashboard/trends?month=2026-13');
    const badAccount = await request('/dashboard/trends?month=2026-11&accounts=abc');

    expect(badMonth.status).toBe(400);
    expect(await badMonth.json()).toEqual({ message: BUDGET_MESSAGES.monthInvalid });
    expect(badAccount.status).toBe(400);
    expect(await badAccount.json()).toEqual({ message: TRANSACTION_MESSAGES.filtersInvalid });
  });

  it('responde 401 sem sessão', async () => {
    const response = await fetch(`${server.baseUrl}/dashboard/trends?month=2026-11`);

    expect(response.status).toBe(401);
  });
});

describe('GET /dashboard/daily', () => {
  const dailyEmail = `dashboard-daily-${crypto.randomUUID()}@test.local`;
  let server: TestServer;
  let userId: string;
  let accountId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (
      await prisma.user.create({ data: { name: 'Ana', email: dailyEmail, passwordHash: 'x' } })
    ).id;
    accountId = (
      await prisma.account.create({
        data: { userId, name: 'Corrente', type: 'CHECKING', initialBalance: 100000 },
      })
    ).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: dailyEmail } });
  });

  afterAll(async () => {
    await server.close();
  });

  function request(path: string) {
    return fetch(`${server.baseUrl}${path}`, { headers: { cookie: sessionCookie(userId) } });
  }

  it('devolve os dias do mês e o pico', async () => {
    const month = toMonthKey(today());

    const response = await request(`/dashboard/daily?month=${month}&accounts=${accountId}`);
    const body = (await response.json()) as { days: { date: string; amount: number }[] };

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ month, today: today(), peak: null });
    expect(body.days[0]).toEqual({ date: `${month}-01`, amount: 0 });
  });

  it('recusa mês inválido e conta malformada', async () => {
    const badMonth = await request('/dashboard/daily?month=2026-13');
    const badAccount = await request('/dashboard/daily?month=2026-11&accounts=abc');

    expect(badMonth.status).toBe(400);
    expect(await badMonth.json()).toEqual({ message: BUDGET_MESSAGES.monthInvalid });
    expect(badAccount.status).toBe(400);
    expect(await badAccount.json()).toEqual({ message: TRANSACTION_MESSAGES.filtersInvalid });
  });

  it('responde 401 sem sessão', async () => {
    const response = await fetch(`${server.baseUrl}/dashboard/daily?month=2026-11`);

    expect(response.status).toBe(401);
  });
});

describe('GET /dashboard/flow', () => {
  const flowEmail = `dashboard-flow-${crypto.randomUUID()}@test.local`;
  let server: TestServer;
  let userId: string;
  let accountId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (
      await prisma.user.create({ data: { name: 'Ana', email: flowEmail, passwordHash: 'x' } })
    ).id;
    accountId = (
      await prisma.account.create({ data: { userId, name: 'Corrente', type: 'CHECKING' } })
    ).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: flowEmail } });
  });

  afterAll(async () => {
    await server.close();
  });

  function request(path: string) {
    return fetch(`${server.baseUrl}${path}`, { headers: { cookie: sessionCookie(userId) } });
  }

  it('devolve receitas e despesas do mês por categoria', async () => {
    const response = await request(`/dashboard/flow?month=2026-11&accounts=${accountId}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      month: '2026-11',
      income: [],
      expenses: [],
      subcategoryExpenses: [],
    });
  });

  it('recusa mês inválido e conta malformada', async () => {
    const badMonth = await request('/dashboard/flow?month=2026-13');
    const badAccount = await request('/dashboard/flow?month=2026-11&accounts=abc');

    expect(badMonth.status).toBe(400);
    expect(await badMonth.json()).toEqual({ message: BUDGET_MESSAGES.monthInvalid });
    expect(badAccount.status).toBe(400);
    expect(await badAccount.json()).toEqual({ message: TRANSACTION_MESSAGES.filtersInvalid });
  });

  it('responde 401 sem sessão', async () => {
    const response = await fetch(`${server.baseUrl}/dashboard/flow?month=2026-11`);

    expect(response.status).toBe(401);
  });
});

describe('GET /dashboard/accounts e /dashboard/recent', () => {
  const widgetsEmail = `dashboard-widgets-${crypto.randomUUID()}@test.local`;
  let server: TestServer;
  let userId: string;
  let accountId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (
      await prisma.user.create({ data: { name: 'Ana', email: widgetsEmail, passwordHash: 'x' } })
    ).id;
    accountId = (
      await prisma.account.create({
        data: { userId, name: 'Corrente', type: 'CHECKING', initialBalance: 100000 },
      })
    ).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: widgetsEmail } });
  });

  afterAll(async () => {
    await server.close();
  });

  function request(path: string) {
    return fetch(`${server.baseUrl}${path}`, { headers: { cookie: sessionCookie(userId) } });
  }

  it('devolve o saldo de cada conta na data do saldo total', async () => {
    const response = await request(`/dashboard/accounts?month=2026-10&accounts=${accountId}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      month: '2026-10',
      endDate: '2026-10-31',
      accounts: [{ id: accountId, name: 'Corrente', type: 'CHECKING', balance: 100000 }],
    });
  });

  it('devolve as últimas transações do mês', async () => {
    const month = toMonthKey(today());

    const response = await request(`/dashboard/recent?month=${month}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ month, today: today(), items: [] });
  });

  it.each(['accounts', 'recent'])(
    '/dashboard/%s recusa mês inválido e conta malformada',
    async (path) => {
      const badMonth = await request(`/dashboard/${path}?month=2026-13`);
      const badAccount = await request(`/dashboard/${path}?month=2026-11&accounts=abc`);

      expect(badMonth.status).toBe(400);
      expect(await badMonth.json()).toEqual({ message: BUDGET_MESSAGES.monthInvalid });
      expect(badAccount.status).toBe(400);
      expect(await badAccount.json()).toEqual({ message: TRANSACTION_MESSAGES.filtersInvalid });
    },
  );

  it.each(['accounts', 'recent'])('/dashboard/%s responde 401 sem sessão', async (path) => {
    const response = await fetch(`${server.baseUrl}/dashboard/${path}?month=2026-11`);

    expect(response.status).toBe(401);
  });
});
