import { today } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

type Owner = { userId: string; accountId: string; categoryId: string; transactionId: string };

const emails = [
  `iso-ana-${crypto.randomUUID()}@test.local`,
  `iso-bia-${crypto.randomUUID()}@test.local`,
];

async function createOwner(email: string): Promise<Owner> {
  const { id: userId } = await prisma.user.create({
    data: { name: 'Dona', email, passwordHash: 'x' },
  });
  const { id: accountId } = await prisma.account.create({
    data: { userId, name: 'Conta', type: 'CHECKING' },
  });
  const { id: categoryId } = await prisma.category.create({
    data: { userId, name: 'Mercado', type: 'EXPENSE', color: '#000000' },
  });
  const { id: transactionId } = await prisma.transaction.create({
    data: {
      userId,
      accountId,
      categoryId,
      type: 'EXPENSE',
      amount: -1000,
      date: new Date(`${today()}T00:00:00.000Z`),
      description: 'Feira',
    },
  });
  return { userId, accountId, categoryId, transactionId };
}

// Um servidor só: quem responde é decidido pela sessão de cada requisição
describe('isolamento entre usuários', () => {
  let server: TestServer;
  let ana: Owner;
  let bia: Owner;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    ana = await createOwner(emails[0]!);
    bia = await createOwner(emails[1]!);
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  function as(owner: Owner, method: string, path: string, body?: unknown) {
    return fetch(`${server.baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie: sessionCookie(owner.userId) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function idsOf(response: Response, list: (json: never) => { id: string }[]) {
    expect(response.status).toBe(200);
    return list((await response.json()) as never).map((item) => item.id);
  }

  it('cada um lista só as próprias contas, categorias e transações', async () => {
    const period = `from=${today()}&to=${today()}`;

    for (const [me, other] of [
      [ana, bia],
      [bia, ana],
    ] as const) {
      const accounts = await idsOf(
        await as(me, 'GET', '/accounts'),
        (json: { id: string }[]) => json,
      );
      const categories = await idsOf(
        await as(me, 'GET', '/categories'),
        (json: { id: string }[]) => json,
      );
      const response = await as(me, 'GET', `/transactions?${period}`);
      const transactions = JSON.stringify(await response.json());

      expect(accounts).toContain(me.accountId);
      expect(accounts).not.toContain(other.accountId);
      expect(categories).toContain(me.categoryId);
      expect(categories).not.toContain(other.categoryId);
      expect(transactions).toContain(me.transactionId);
      expect(transactions).not.toContain(other.transactionId);
    }
  });

  it('responde 404 ao ler, editar ou excluir pelo id do outro, sem alterar nada', async () => {
    const attempts: [string, string, unknown?][] = [
      ['PATCH', `/accounts/${bia.accountId}`, { name: 'Invadida' }],
      ['DELETE', `/accounts/${bia.accountId}`],
      ['PATCH', `/categories/${bia.categoryId}`, { name: 'Invadida' }],
      ['DELETE', `/categories/${bia.categoryId}`],
      ['GET', `/transactions/${bia.transactionId}`],
      [
        'PUT',
        `/transactions/${bia.transactionId}`,
        {
          type: 'EXPENSE',
          amount: 1,
          date: today(),
          description: 'Invadida',
          accountId: bia.accountId,
          categoryId: bia.categoryId,
        },
      ],
      ['DELETE', `/transactions/${bia.transactionId}`],
    ];

    for (const [method, path, body] of attempts) {
      const response = await as(ana, method, path, body);
      expect(response.status, `${method} ${path}`).toBe(404);
    }

    expect(await prisma.account.findUnique({ where: { id: bia.accountId } })).toMatchObject({
      name: 'Conta',
    });
    expect(await prisma.category.findUnique({ where: { id: bia.categoryId } })).toMatchObject({
      name: 'Mercado',
    });
    expect(await prisma.transaction.findUnique({ where: { id: bia.transactionId } })).toMatchObject(
      {
        description: 'Feira',
      },
    );
  });

  it('responde 404 ao usar no corpo a conta ou a categoria do outro', async () => {
    const body = { type: 'EXPENSE', amount: 1, date: today(), description: 'Teste' };

    const otherAccount = await as(ana, 'POST', '/transactions', {
      ...body,
      accountId: bia.accountId,
      categoryId: ana.categoryId,
    });
    const otherCategory = await as(ana, 'POST', '/transactions', {
      ...body,
      accountId: ana.accountId,
      categoryId: bia.categoryId,
    });

    expect(otherAccount.status).toBe(404);
    expect(otherCategory.status).toBe(404);
    expect(await prisma.transaction.count({ where: { userId: ana.userId } })).toBe(1);
  });

  it('cada um lista, renomeia e exclui só as próprias tags', async () => {
    const [anaTag, biaTag] = await Promise.all(
      [ana, bia].map((owner) =>
        prisma.tag.create({ data: { userId: owner.userId, name: 'viagem', key: 'viagem' } }),
      ),
    );

    const listed = await idsOf(await as(ana, 'GET', '/tags'), (json: { id: string }[]) => json);
    const renamed = await as(ana, 'PUT', `/tags/${biaTag!.id}`, { name: 'invadida' });
    const deleted = await as(ana, 'DELETE', `/tags/${biaTag!.id}`);

    expect(listed).toEqual([anaTag!.id]);
    expect(renamed.status).toBe(404);
    expect(deleted.status).toBe(404);
    expect(await prisma.tag.findUnique({ where: { id: biaTag!.id } })).toMatchObject({
      name: 'viagem',
    });
  });

  it('cada um lê, grava e copia só os próprios orçamentos', async () => {
    const month = today().slice(0, 7);
    for (const owner of [ana, bia]) {
      await prisma.budget.create({
        data: {
          userId: owner.userId,
          categoryId: owner.categoryId,
          month: new Date(`${month}-01T00:00:00.000Z`),
          amount: 1000,
        },
      });
    }

    const read = await (await as(ana, 'GET', `/budgets?month=${month}`)).json();
    const withOthers = await as(ana, 'PUT', '/budgets', {
      months: [{ month, budgets: [{ categoryId: bia.categoryId, amount: 1 }] }],
    });
    await as(ana, 'PUT', '/budgets', { months: [{ month, budgets: [] }] });

    expect(JSON.stringify(read)).toContain(ana.categoryId);
    expect(JSON.stringify(read)).not.toContain(bia.categoryId);
    expect(withOthers.status).toBe(404);
    expect(await prisma.budget.count({ where: { userId: bia.userId } })).toBe(1);
  });

  it('o acompanhamento do mês soma só as transações e os orçamentos de cada um', async () => {
    const month = today().slice(0, 7);
    for (const owner of [ana, bia]) {
      await prisma.budget.create({
        data: {
          userId: owner.userId,
          categoryId: owner.categoryId,
          month: new Date(`${month}-01T00:00:00.000Z`),
          amount: 5000,
        },
      });
    }

    for (const [me, other] of [
      [ana, bia],
      [bia, ana],
    ] as const) {
      const response = await as(me, 'GET', `/budgets/progress?month=${month}`);
      const body = (await response.json()) as {
        categories: { categoryId: string; spent: number }[];
        daily: { amount: number }[];
      };

      expect(response.status).toBe(200);
      expect(body.categories).toEqual([
        expect.objectContaining({ categoryId: me.categoryId, spent: 1000 }),
      ]);
      expect(JSON.stringify(body)).not.toContain(other.categoryId);
      expect(body.daily).toEqual([expect.objectContaining({ amount: 1000 })]);
    }
  });

  it('a visão geral soma só as contas e transações de cada um', async () => {
    const month = today().slice(0, 7);

    for (const [me, other] of [
      [ana, bia],
      [bia, ana],
    ] as const) {
      const response = await as(
        me,
        'GET',
        `/dashboard/overview?month=${month}&accounts=${other.accountId}`,
      );
      const body = (await response.json()) as {
        accountIds: string[];
        filtered: boolean;
        expense: number;
        balance: { end: number };
      };

      expect(response.status).toBe(200);
      expect(body).toMatchObject({
        accountIds: [me.accountId],
        filtered: false,
        expense: 1000,
        balance: { end: -1000 },
      });
    }
  });
  it('o gráfico da visão geral soma só as contas, transações e categorias de cada um', async () => {
    const month = today().slice(0, 7);

    for (const [me, other] of [
      [ana, bia],
      [bia, ana],
    ] as const) {
      const response = await as(
        me,
        'GET',
        `/dashboard/trends?month=${month}&accounts=${other.accountId}`,
      );
      const body = (await response.json()) as {
        months: { expense: number; balance: number | null }[];
        categories: { id: string }[];
      };

      expect(response.status).toBe(200);
      expect(body.months.at(-1)).toMatchObject({ expense: 1000, balance: -1000 });
      expect(body.categories.map((category) => category.id)).toEqual([me.categoryId]);
      expect(JSON.stringify(body)).not.toContain(other.categoryId);
    }
  });

  it('o calendário da visão geral soma só as contas e transações de cada um', async () => {
    const month = today().slice(0, 7);

    for (const [me, other] of [
      [ana, bia],
      [bia, ana],
    ] as const) {
      const response = await as(
        me,
        'GET',
        `/dashboard/daily?month=${month}&accounts=${other.accountId}`,
      );
      const body = (await response.json()) as {
        days: { date: string; amount: number }[];
        peak: { amount: number; description: string } | null;
      };

      expect(response.status).toBe(200);
      expect(body.days.find((day) => day.date === today())).toEqual({
        date: today(),
        amount: 1000,
      });
      expect(body.peak).toMatchObject({ amount: 1000, description: 'Feira' });
    }
  });

  it('importa, confere duplicadas, lê e desfaz só com a própria conta, categoria e lote', async () => {
    const row = { date: today(), amount: -1000, description: 'Feira' };
    const importBody = (accountId: string, categoryId: string) => ({
      accountId,
      fileName: 'extrato.csv',
      keepBalance: true,
      tags: [],
      rows: [{ ...row, line: 2, categoryId, note: null }],
    });
    const biaBatch = await prisma.importBatch.create({
      data: {
        userId: bia.userId,
        accountId: bia.accountId,
        fileName: 'dela.csv',
        transactionCount: 1,
        balanceAdjustment: 1000,
      },
    });
    await prisma.transaction.update({
      where: { id: bia.transactionId },
      data: { importBatchId: biaBatch.id },
    });

    const attempts: [string, string, unknown?][] = [
      ['POST', '/imports/duplicates', { accountId: bia.accountId, rows: [row] }],
      ['POST', '/imports', importBody(bia.accountId, ana.categoryId)],
      ['POST', '/imports', importBody(ana.accountId, bia.categoryId)],
      ['GET', `/imports/${biaBatch.id}`],
      ['DELETE', `/imports/${biaBatch.id}`],
    ];
    for (const [method, path, body] of attempts) {
      const response = await as(ana, method, path, body);
      expect(response.status, `${method} ${path}`).toBe(404);
    }

    // A duplicada de Ana não enxerga a transação igual de Bia
    const own = await as(ana, 'POST', '/imports/duplicates', {
      accountId: ana.accountId,
      rows: [{ ...row, description: 'outra coisa' }],
    });
    expect(await own.json()).toEqual({ duplicates: [] });

    expect(await prisma.importBatch.count({ where: { userId: ana.userId } })).toBe(0);
    expect(await prisma.transaction.count({ where: { userId: ana.userId } })).toBe(1);
    expect(await prisma.importBatch.findUnique({ where: { id: biaBatch.id } })).not.toBeNull();
    expect(
      await prisma.transaction.findUnique({ where: { id: bia.transactionId } }),
    ).not.toBeNull();
  });
});
