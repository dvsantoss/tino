import { BUDGET_MESSAGES, CATEGORY_COLORS, toDbDate, toMonthKey, today } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `budgets-${crypto.randomUUID()}@test.local`;
const otherEmail = `budgets-other-${crypto.randomUUID()}@test.local`;

type Budget = { categoryId: string; amount: number };
type MonthBudgets = { month: string; budgets: Budget[] };

describe('/budgets', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let food: string;
  let home: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
    ).id;
    food = (await createCategoryFor(userId, 'Alimentação')).id;
    home = (await createCategoryFor(userId, 'Moradia')).id;
  });

  afterEach(async () => {
    await prisma.budget.deleteMany({ where: { userId: { in: [userId, otherUserId] } } });
    await prisma.transaction.deleteMany({ where: { userId: { in: [userId, otherUserId] } } });
    await prisma.category.deleteMany({
      where: { userId: { in: [userId, otherUserId] }, parentId: { not: null } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [email, otherEmail] } } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  function request(method: string, path: string, body?: unknown, owner = userId) {
    return fetch(`${server.baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie: sessionCookie(owner) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  function createCategoryFor(
    ownerId: string,
    name: string,
    options: { type?: 'EXPENSE' | 'INCOME'; parentId?: string } = {},
  ) {
    return prisma.category.create({
      data: {
        userId: ownerId,
        name,
        type: options.type ?? 'EXPENSE',
        color: CATEGORY_COLORS.food,
        parentId: options.parentId,
      },
    });
  }

  function seedBudget(month: string, categoryId: string, amount: number, owner = userId) {
    return prisma.budget.create({
      data: { userId: owner, categoryId, month: new Date(`${month}-01`), amount },
    });
  }

  async function monthOf(month: string, owner = userId): Promise<MonthBudgets> {
    return (await (
      await request('GET', `/budgets?month=${month}`, undefined, owner)
    ).json()) as MonthBudgets;
  }

  const sorted = (budgets: Budget[]) =>
    [...budgets].sort((a, b) => a.categoryId.localeCompare(b.categoryId));

  async function save(months: MonthBudgets[], owner = userId) {
    return request('PUT', '/budgets', { months }, owner);
  }

  describe('GET /budgets', () => {
    it('devolve só os orçamentos do mês pedido', async () => {
      await seedBudget('2026-11', food, 90000);
      await seedBudget('2026-11', home, 170000);
      await seedBudget('2026-10', food, 80000);

      const response = await request('GET', '/budgets?month=2026-11');

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        month: '2026-11',
        budgets: [
          { categoryId: home, amount: 170000 },
          { categoryId: food, amount: 90000 },
        ],
      });
    });

    it('mês sem orçamento vem vazio, sem herdar do anterior', async () => {
      await seedBudget('2026-11', food, 90000);

      expect(await monthOf('2026-12')).toEqual({ month: '2026-12', budgets: [] });
    });

    it.each(['2026-13', '2026-11-01', ''])('recusa o mês "%s"', async (month) => {
      const response = await request('GET', `/budgets?month=${month}`);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.monthInvalid });
    });
  });

  describe('GET /budgets/progress', () => {
    it('devolve gasto, comprometido e histórico do mês, separados por hoje', async () => {
      const day = today();
      const month = toMonthKey(day);
      await seedBudget(month, home, 170000);
      const { id: accountId } = await prisma.account.create({
        data: { userId, name: 'Corrente', type: 'CHECKING' },
      });
      await prisma.transaction.create({
        data: {
          userId,
          accountId,
          categoryId: home,
          type: 'EXPENSE',
          amount: -140000,
          date: toDbDate(day),
          description: 'Aluguel',
        },
      });

      const response = await request('GET', `/budgets/progress?month=${month}`);
      const body = (await response.json()) as { categories: unknown[] };

      expect(response.status).toBe(200);
      expect(body).toMatchObject({
        month,
        today: day,
        daily: [{ date: day, amount: 140000 }],
        commitments: [],
        nextMonthCommitted: 0,
      });
      expect(body.categories).toContainEqual({
        categoryId: home,
        spent: 140000,
        committed: 0,
        history: expect.arrayContaining([{ month, spent: 140000, budget: 170000 }]) as unknown,
      });
    });

    it.each(['2026-13', ''])('recusa o mês "%s"', async (month) => {
      const response = await request('GET', `/budgets/progress?month=${month}`);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.monthInvalid });
    });

    it('responde 401 sem sessão', async () => {
      const response = await fetch(`${server.baseUrl}/budgets/progress?month=2026-12`);

      expect(response.status).toBe(401);
    });
  });

  describe('GET /budgets/months', () => {
    it('resume cada mês pedido, com os vazios zerados e a virada do ano', async () => {
      await seedBudget('2026-12', food, 90000);
      await seedBudget('2026-12', home, 170000);
      await seedBudget('2027-01', food, 50000);
      await seedBudget('2027-03', food, 1);

      const response = await request('GET', '/budgets/months?from=2026-12&count=3');

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([
        { month: '2026-12', total: 260000, categoryCount: 2 },
        { month: '2027-01', total: 50000, categoryCount: 1 },
        { month: '2027-02', total: 0, categoryCount: 0 },
      ]);
    });

    it.each(['0', '13'])('recusa count=%s', async (count) => {
      const response = await request('GET', `/budgets/months?from=2026-12&count=${count}`);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.monthCountInvalid });
    });
  });

  describe('PUT /budgets', () => {
    it('define, altera e remove, mexendo só no mês enviado', async () => {
      await seedBudget('2026-11', food, 90000);
      await seedBudget('2026-11', home, 170000);
      await seedBudget('2026-12', food, 90000);

      const response = await save([
        { month: '2026-11', budgets: [{ categoryId: food, amount: 95000 }] },
      ]);

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        months: [{ month: '2026-11', budgets: [{ categoryId: food, amount: 95000 }] }],
      });
      expect(await monthOf('2026-12')).toEqual({
        month: '2026-12',
        budgets: [{ categoryId: food, amount: 90000 }],
      });
    });

    it('lista vazia tira todos os orçamentos do mês', async () => {
      await seedBudget('2026-11', food, 90000);

      expect((await save([{ month: '2026-11', budgets: [] }])).status).toBe(200);
      expect((await monthOf('2026-11')).budgets).toEqual([]);
    });

    it('grava vários meses numa chamada', async () => {
      await save([
        { month: '2026-11', budgets: [{ categoryId: food, amount: 1 }] },
        { month: '2026-12', budgets: [{ categoryId: home, amount: 2 }] },
      ]);

      expect((await monthOf('2026-11')).budgets).toEqual([{ categoryId: food, amount: 1 }]);
      expect((await monthOf('2026-12')).budgets).toEqual([{ categoryId: home, amount: 2 }]);
    });

    it.each([
      [0, BUDGET_MESSAGES.amountRequired],
      [10.5, BUDGET_MESSAGES.amountInvalid],
    ])('recusa o valor %s sem gravar nada', async (amount, message) => {
      await seedBudget('2026-11', food, 90000);

      const response = await save([
        {
          month: '2026-11',
          budgets: [
            { categoryId: home, amount: 1 },
            { categoryId: food, amount },
          ],
        },
      ]);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message });
      expect((await monthOf('2026-11')).budgets).toEqual([{ categoryId: food, amount: 90000 }]);
    });

    it('recusa categoria de receita e subcategoria', async () => {
      const salary = await createCategoryFor(userId, 'Salário', { type: 'INCOME' });
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food });

      const income = await save([
        { month: '2026-11', budgets: [{ categoryId: salary.id, amount: 1 }] },
      ]);
      const sub = await save([
        { month: '2026-11', budgets: [{ categoryId: market.id, amount: 1 }] },
      ]);

      expect(income.status).toBe(400);
      expect(await income.json()).toEqual({ message: BUDGET_MESSAGES.categoryNotExpense });
      expect(sub.status).toBe(400);
      expect(await sub.json()).toEqual({ message: BUDGET_MESSAGES.categoryIsSubcategory });
      expect((await monthOf('2026-11')).budgets).toEqual([]);
    });

    it('responde 404 para categoria de outro usuário ou inexistente, sem gravar nada', async () => {
      const others = await createCategoryFor(otherUserId, 'Alimentação');

      for (const categoryId of [others.id, crypto.randomUUID()]) {
        const response = await save([
          {
            month: '2026-11',
            budgets: [
              { categoryId: food, amount: 1 },
              { categoryId, amount: 1 },
            ],
          },
        ]);
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.categoryNotFound });
      }
      expect((await monthOf('2026-11')).budgets).toEqual([]);
    });

    it('não toca nos orçamentos de outro usuário no mesmo mês', async () => {
      const others = await createCategoryFor(otherUserId, 'Alimentação');
      await seedBudget('2026-11', others.id, 5000, otherUserId);

      await save([{ month: '2026-11', budgets: [] }]);

      expect((await monthOf('2026-11', otherUserId)).budgets).toEqual([
        { categoryId: others.id, amount: 5000 },
      ]);
    });
  });

  describe('POST /budgets/copy', () => {
    beforeEach(async () => {
      await seedBudget('2026-11', food, 90000);
      await seedBudget('2026-11', home, 170000);
    });

    it('copia a origem para os meses vazios', async () => {
      const response = await request('POST', '/budgets/copy', {
        from: '2026-11',
        to: ['2027-01', '2026-12'],
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        copied: ['2026-12', '2027-01'],
        before: [
          { month: '2026-12', budgets: [] },
          { month: '2027-01', budgets: [] },
        ],
      });
      for (const month of ['2026-12', '2027-01']) {
        expect(sorted((await monthOf(month)).budgets)).toEqual(
          sorted([
            { categoryId: food, amount: 90000 },
            { categoryId: home, amount: 170000 },
          ]),
        );
      }
    });

    it('sem replace mantém o mês que já tem orçamento', async () => {
      await seedBudget('2026-12', food, 50000);

      const response = await request('POST', '/budgets/copy', {
        from: '2026-11',
        to: ['2026-12', '2027-01'],
      });

      expect(((await response.json()) as { copied: string[] }).copied).toEqual(['2027-01']);
      expect((await monthOf('2026-12')).budgets).toEqual([{ categoryId: food, amount: 50000 }]);
    });

    it('com replace deixa o mês igual à origem, tirando o que ela não tem', async () => {
      const leisure = (await createCategoryFor(userId, 'Lazer')).id;
      await seedBudget('2026-12', leisure, 50000);

      const response = await request('POST', '/budgets/copy', {
        from: '2026-11',
        to: ['2026-12'],
        replace: true,
      });

      expect(await response.json()).toEqual({
        copied: ['2026-12'],
        before: [{ month: '2026-12', budgets: [{ categoryId: leisure, amount: 50000 }] }],
      });
      expect(sorted((await monthOf('2026-12')).budgets)).toEqual(
        sorted([
          { categoryId: food, amount: 90000 },
          { categoryId: home, amount: 170000 },
        ]),
      );
    });

    it('desfaz mandando o before para o PUT', async () => {
      await seedBudget('2026-12', food, 50000);

      const { before } = (await (
        await request('POST', '/budgets/copy', {
          from: '2026-11',
          to: ['2026-12', '2027-01'],
          replace: true,
        })
      ).json()) as { before: MonthBudgets[] };
      const undo = await save(before);

      expect(undo.status).toBe(200);
      expect((await monthOf('2026-12')).budgets).toEqual([{ categoryId: food, amount: 50000 }]);
      expect((await monthOf('2027-01')).budgets).toEqual([]);
    });

    it('recusa origem sem orçamento', async () => {
      const response = await request('POST', '/budgets/copy', { from: '2026-09', to: ['2026-10'] });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.copySourceEmpty });
      expect((await monthOf('2026-10')).budgets).toEqual([]);
    });

    it('recusa destino fora dos 12 meses seguintes', async () => {
      const response = await request('POST', '/budgets/copy', { from: '2026-11', to: ['2027-12'] });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.copyTargetOutOfRange });
    });

    it('não copia de outro usuário nem para ele', async () => {
      const response = await request(
        'POST',
        '/budgets/copy',
        { from: '2026-11', to: ['2026-12'] },
        otherUserId,
      );

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: BUDGET_MESSAGES.copySourceEmpty });

      await request('POST', '/budgets/copy', { from: '2026-11', to: ['2026-12'] });
      expect((await monthOf('2026-12', otherUserId)).budgets).toEqual([]);
    });
  });
});
