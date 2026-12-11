import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getBudgetProgress } from './budgets.progress.js';

describe('getBudgetProgress', () => {
  const emails = [
    `progress-${crypto.randomUUID()}@test.local`,
    `progress-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let accountId: string;
  let otherAccountId: string;
  let savingsId: string;
  let homeId: string;
  let internetId: string;
  let travelId: string;
  let salaryId: string;
  let otherHomeId: string;

  function category(
    owner: string,
    name: string,
    type: 'INCOME' | 'EXPENSE' = 'EXPENSE',
    parentId: string | null = null,
  ) {
    return prisma.category.create({
      data: { userId: owner, name, type, color: '#D9779C', parentId },
    });
  }

  function expense(categoryId: string, amount: number, date: string, description = 'x') {
    return prisma.transaction.create({
      data: {
        userId,
        accountId,
        categoryId,
        type: 'EXPENSE',
        amount: -amount,
        date: new Date(date),
        description,
      },
    });
  }

  function budget(categoryId: string, month: string, amount: number, owner = userId) {
    return prisma.budget.create({
      data: { userId: owner, categoryId, month: new Date(`${month}-01`), amount },
    });
  }

  const findCategory = (
    result: Awaited<ReturnType<typeof getBudgetProgress>>,
    categoryId: string,
  ) => result.categories.find((item) => item.categoryId === categoryId)!;

  beforeEach(async () => {
    const createUser = (email: string) =>
      prisma.user.create({ data: { name: 'A', email, passwordHash: 'x' } });
    userId = (await createUser(emails[0]!)).id;
    otherUserId = (await createUser(emails[1]!)).id;
    const createAccount = (owner: string) =>
      prisma.account.create({ data: { userId: owner, name: 'Corrente', type: 'CHECKING' } });
    accountId = (await createAccount(userId)).id;
    savingsId = (await createAccount(userId)).id;
    otherAccountId = (await createAccount(otherUserId)).id;
    homeId = (await category(userId, 'Moradia')).id;
    internetId = (await category(userId, 'Internet', 'EXPENSE', homeId)).id;
    travelId = (await category(userId, 'Viagem')).id;
    salaryId = (await category(userId, 'Salário', 'INCOME')).id;
    otherHomeId = (await category(otherUserId, 'Moradia')).id;
  });

  afterEach(async () => {
    const owners = [userId, otherUserId];
    await prisma.budget.deleteMany({ where: { userId: { in: owners } } });
    await prisma.transaction.deleteMany({ where: { userId: { in: owners } } });
    await prisma.category.deleteMany({
      where: { userId: { in: owners }, parentId: { not: null } },
    });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('separa gasto até hoje e comprometido depois, somando as subcategorias na principal', async () => {
    await budget(homeId, '2026-12', 170000);
    await expense(homeId, 140000, '2026-12-05', 'Aluguel');
    await expense(internetId, 9990, '2026-12-11', 'Internet atrasada');
    await expense(internetId, 9990, '2026-12-28', 'Internet');
    await expense(travelId, 80000, '2026-12-15', 'Passagem');

    const result = await getBudgetProgress(userId, '2026-12', '2026-12-11');

    expect(result.month).toBe('2026-12');
    expect(result.today).toBe('2026-12-11');
    expect(result.categories.map((item) => item.categoryId).sort()).toEqual(
      [homeId, travelId].sort(),
    );
    expect(findCategory(result, homeId)).toMatchObject({ spent: 149990, committed: 9990 });
    expect(findCategory(result, travelId)).toMatchObject({ spent: 0, committed: 80000 });
    expect(result.commitments).toEqual([
      expect.objectContaining({ date: '2026-12-15', amount: 80000, categoryId: travelId }),
      expect.objectContaining({
        date: '2026-12-28',
        description: 'Internet',
        amount: 9990,
        categoryId: homeId,
      }),
    ]);
  });

  it('passa a despesa de comprometido para gasto quando a data chega', async () => {
    await expense(homeId, 9990, '2026-12-28');

    const before = await getBudgetProgress(userId, '2026-12', '2026-12-27');
    const after = await getBudgetProgress(userId, '2026-12', '2026-12-28');

    expect(findCategory(before, homeId)).toMatchObject({ spent: 0, committed: 9990 });
    expect(findCategory(after, homeId)).toMatchObject({ spent: 9990, committed: 0 });
    expect(after.commitments).toEqual([]);
  });

  it('deixa receita e transferência fora de gasto, comprometido, dias e histórico', async () => {
    await budget(homeId, '2026-12', 170000);
    await prisma.transaction.create({
      data: {
        userId,
        accountId,
        categoryId: salaryId,
        type: 'INCOME',
        amount: 500000,
        date: new Date('2026-12-05'),
        description: 'Salário',
      },
    });
    const transferId = crypto.randomUUID();
    await prisma.transaction.createMany({
      data: [
        { accountId, amount: -30000, date: '2026-12-20' },
        { accountId: savingsId, amount: 30000, date: '2026-12-20' },
      ].map(({ accountId: account, amount, date }) => ({
        userId,
        accountId: account,
        type: 'TRANSFER' as const,
        amount,
        date: new Date(date),
        description: 'Reserva',
        transferId,
      })),
    });

    const result = await getBudgetProgress(userId, '2026-12', '2026-12-11');

    expect(result.categories.every((item) => item.spent === 0 && item.committed === 0)).toBe(true);
    expect(result.categories.flatMap((item) => item.history).every((item) => !item.spent)).toBe(
      true,
    );
    expect(result.daily).toEqual([]);
    expect(result.commitments).toEqual([]);
  });

  it('no mês futuro, tudo é comprometido, inclusive em categoria sem orçamento', async () => {
    await budget(homeId, '2027-01', 170000);
    await expense(homeId, 140000, '2027-01-05');
    await expense(travelId, 80000, '2027-01-15');

    const result = await getBudgetProgress(userId, '2027-01', '2026-12-11');

    expect(findCategory(result, homeId)).toMatchObject({ spent: 0, committed: 140000 });
    expect(findCategory(result, travelId)).toMatchObject({ spent: 0, committed: 80000 });
    expect(result.commitments).toHaveLength(2);
    expect(result.nextMonthCommitted).toBe(0);
  });

  it('deixa a despesa do mês seguinte só em nextMonthCommitted', async () => {
    await budget(homeId, '2026-12', 170000);
    await expense(homeId, 140000, '2027-01-05');
    await expense(homeId, 18000, '2027-01-05');
    await expense(travelId, 50000, '2027-02-01');

    const result = await getBudgetProgress(userId, '2026-12', '2026-12-11');

    expect(findCategory(result, homeId)).toMatchObject({ spent: 0, committed: 0 });
    expect(result.daily).toEqual([]);
    expect(result.commitments).toEqual([]);
    expect(result.nextMonthCommitted).toBe(158000);
  });

  it('no mês passado, tudo é gasto', async () => {
    await budget(homeId, '2026-11', 170000);
    await expense(homeId, 140000, '2026-11-05');
    await expense(internetId, 9990, '2026-11-30');

    const result = await getBudgetProgress(userId, '2026-11', '2026-12-11');

    expect(findCategory(result, homeId)).toMatchObject({ spent: 149990, committed: 0 });
    expect(result.commitments).toEqual([]);
    expect(result.daily).toEqual([
      { date: '2026-11-05', amount: 140000 },
      { date: '2026-11-30', amount: 9990 },
    ]);
  });

  it('traz 6 meses de histórico com o orçamento de cada mês, sem o futuro', async () => {
    await budget(homeId, '2026-07', 150000);
    await budget(homeId, '2026-12', 170000);
    await expense(homeId, 160000, '2026-07-05');
    await expense(internetId, 9990, '2026-10-10');
    await expense(homeId, 140000, '2026-12-05');
    await expense(homeId, 9990, '2026-12-28');
    await expense(homeId, 99999, '2026-06-30');

    const { history } = findCategory(
      await getBudgetProgress(userId, '2026-12', '2026-12-11'),
      homeId,
    );

    expect(history).toEqual([
      { month: '2026-07', spent: 160000, budget: 150000 },
      { month: '2026-08', spent: 0, budget: null },
      { month: '2026-09', spent: 0, budget: null },
      { month: '2026-10', spent: 9990, budget: null },
      { month: '2026-11', spent: 0, budget: null },
      { month: '2026-12', spent: 140000, budget: 170000 },
    ]);
  });

  it('soma por dia só as categorias orçadas no mês, gasto e comprometido', async () => {
    await budget(homeId, '2026-12', 170000);
    await expense(homeId, 140000, '2026-12-05');
    await expense(internetId, 1000, '2026-12-05');
    await expense(homeId, 9990, '2026-12-28');
    await expense(travelId, 80000, '2026-12-05');

    const result = await getBudgetProgress(userId, '2026-12', '2026-12-11');

    expect(result.daily).toEqual([
      { date: '2026-12-05', amount: 141000 },
      { date: '2026-12-28', amount: 9990 },
    ]);
  });

  it('ignora transações e orçamentos de outro usuário', async () => {
    await budget(otherHomeId, '2026-12', 100000, otherUserId);
    await prisma.transaction.create({
      data: {
        userId: otherUserId,
        accountId: otherAccountId,
        categoryId: otherHomeId,
        type: 'EXPENSE',
        amount: -50000,
        date: new Date('2026-12-05'),
        description: 'x',
      },
    });

    const result = await getBudgetProgress(userId, '2026-12', '2026-12-11');

    expect(result.categories.map((item) => item.categoryId)).not.toContain(otherHomeId);
    expect(result.categories.every((item) => item.spent === 0)).toBe(true);
    expect(result.daily).toEqual([]);
  });
});
