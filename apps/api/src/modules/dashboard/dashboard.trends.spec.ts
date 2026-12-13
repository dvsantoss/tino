import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getDashboardOverview } from './dashboard.overview.js';
import { getDashboardTrends } from './dashboard.trends.js';

const DAY = '2026-11-22';

describe('getDashboardTrends', () => {
  const emails = [
    `trends-${crypto.randomUUID()}@test.local`,
    `trends-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let archivedId: string;
  let otherAccountId: string;
  let foodId: string;
  let marketId: string;
  let homeId: string;
  let salaryId: string;

  function entry(
    accountId: string,
    categoryId: string,
    amount: number,
    date: string,
    owner = userId,
  ) {
    const type = categoryId === salaryId ? 'INCOME' : 'EXPENSE';
    return prisma.transaction.create({
      data: {
        userId: owner,
        accountId,
        categoryId,
        type,
        amount: type === 'INCOME' ? amount : -amount,
        date: new Date(date),
        description: 'x',
      },
    });
  }

  async function transfer(fromId: string, toId: string, amount: number, date: string) {
    const transferId = crypto.randomUUID();
    const leg = (accountId: string, signed: number) => ({
      userId,
      accountId,
      type: 'TRANSFER' as const,
      amount: signed,
      date: new Date(date),
      description: 'Transferência',
      transferId,
    });
    await prisma.transaction.createMany({ data: [leg(fromId, -amount), leg(toId, amount)] });
  }

  beforeEach(async () => {
    const createUser = (email: string) =>
      prisma.user.create({ data: { name: 'A', email, passwordHash: 'x' } });
    userId = (await createUser(emails[0]!)).id;
    otherUserId = (await createUser(emails[1]!)).id;
    const createAccount = (owner: string, initialBalance: number, archived = false) =>
      prisma.account.create({
        data: {
          userId: owner,
          name: 'Conta',
          type: 'CHECKING',
          initialBalance,
          archivedAt: archived ? new Date() : null,
        },
      });
    checkingId = (await createAccount(userId, 100000)).id;
    savingsId = (await createAccount(userId, 500000)).id;
    archivedId = (await createAccount(userId, 70000, true)).id;
    otherAccountId = (await createAccount(otherUserId, 900000)).id;
    const createCategory = (
      name: string,
      type: 'INCOME' | 'EXPENSE',
      color: string,
      parentId?: string,
    ) => prisma.category.create({ data: { userId, name, type, color, parentId } });
    foodId = (await createCategory('Alimentação', 'EXPENSE', '#E0A44A')).id;
    marketId = (await createCategory('Mercado', 'EXPENSE', '#000000', foodId)).id;
    homeId = (await createCategory('Moradia', 'EXPENSE', '#6E7FD9')).id;
    salaryId = (await createCategory('Salário', 'INCOME', '#17794A')).id;
  });

  afterEach(async () => {
    await prisma.transaction.deleteMany({ where: { userId: { in: [userId, otherUserId] } } });
    await prisma.category.deleteMany({ where: { userId, parentId: { not: null } } });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('devolve os 12 meses até o da tela, com zero nos meses sem lançamento', async () => {
    await entry(checkingId, salaryId, 580000, '2026-11-05');
    await entry(checkingId, homeId, 165000, '2025-12-10');

    const { months } = await getDashboardTrends(userId, { month: '2026-11' }, DAY);

    expect(months.map((item) => item.month)).toEqual([
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
    ]);
    expect(months[0]).toMatchObject({ income: 0, expense: 165000 });
    expect(months[5]).toMatchObject({ income: 0, expense: 0 });
    expect(months[11]).toMatchObject({ income: 580000, expense: 0 });
  });

  it('a janela termina no mês atual e o mês da tela fica no lugar dele', async () => {
    const inside = await getDashboardTrends(userId, { month: '2026-03' }, DAY);
    const older = await getDashboardTrends(userId, { month: '2025-06' }, DAY);
    const future = await getDashboardTrends(userId, { month: '2027-02' }, DAY);

    expect(inside.months.at(-1)!.month).toBe('2026-11');
    expect(inside.months.findIndex((item) => item.month === '2026-03')).toBe(3);
    // Fora da janela, ela anda o mínimo para incluir o mês escolhido
    expect(older.months[0]!.month).toBe('2025-06');
    expect(future.months.at(-1)!.month).toBe('2027-02');
  });

  it('o mês da tela tem as mesmas receitas e despesas da visão geral', async () => {
    await entry(checkingId, salaryId, 685000, '2026-11-05');
    await entry(checkingId, foodId, 100000, '2026-11-10');
    // Data futura, conta arquivada e transferência
    await entry(checkingId, homeId, 165000, '2026-11-28');
    await entry(archivedId, foodId, 20000, '2026-11-12');
    await transfer(checkingId, savingsId, 50000, '2026-11-15');

    for (const filters of [
      { month: '2026-11' as const },
      { month: '2026-11' as const, accounts: [checkingId] },
    ]) {
      const trends = await getDashboardTrends(userId, filters, DAY);
      const overview = await getDashboardOverview(userId, filters, DAY);

      expect(trends.months[11]).toMatchObject({
        income: overview.income,
        expense: overview.expense,
      });
    }
    const unfiltered = await getDashboardTrends(userId, { month: '2026-11' }, DAY);
    expect(unfiltered.months[11]).toMatchObject({ income: 685000, expense: 285000 });
  });

  it('o filtro de contas vale para as três séries, ignorando conta de fora', async () => {
    await entry(checkingId, foodId, 10000, '2026-11-10');
    await entry(savingsId, homeId, 30000, '2026-11-11');

    const trends = await getDashboardTrends(
      userId,
      { month: '2026-11', accounts: [savingsId, otherAccountId] },
      DAY,
    );

    expect(trends.months[11]).toMatchObject({ expense: 30000, balance: 470000 });
    expect(trends.expenses).toEqual([{ month: '2026-11', categoryId: homeId, amount: 30000 }]);
    expect(trends.categories.map((category) => category.id)).toEqual([homeId]);
  });

  it('o saldo é o do fim de cada mês, o de hoje no mês atual e nulo depois de hoje', async () => {
    await entry(checkingId, salaryId, 50000, '2026-10-31');
    await entry(checkingId, foodId, 10000, '2026-11-20');
    // Data futura no mês atual não entra no saldo
    await entry(checkingId, homeId, 40000, '2026-11-25');

    const trends = await getDashboardTrends(userId, { month: '2027-01' }, DAY);
    const balances = trends.months.map((item) => item.balance);

    expect(balances.slice(-4)).toEqual([650000, 640000, null, null]);
    expect(balances[0]).toBe(600000);
  });

  it('o saldo do mês da tela é o do hero', async () => {
    await entry(checkingId, salaryId, 50000, '2026-10-15');
    await entry(savingsId, foodId, 10000, '2026-11-20');

    for (const month of ['2026-11', '2026-10'] as const) {
      const trends = await getDashboardTrends(userId, { month }, DAY);
      const overview = await getDashboardOverview(userId, { month }, DAY);

      const selected = trends.months.find((item) => item.month === month);
      expect(selected!.balance).toBe(overview.balance.end);
    }
  });

  it('transferência muda o saldo das contas filtradas, mas não as receitas, despesas e categorias', async () => {
    await transfer(checkingId, savingsId, 25000, '2026-11-15');

    const trends = await getDashboardTrends(
      userId,
      { month: '2026-11', accounts: [checkingId] },
      DAY,
    );

    expect(trends.months[11]).toEqual({
      month: '2026-11',
      income: 0,
      expense: 0,
      balance: 75000,
    });
    expect(trends.expenses).toEqual([]);
    expect(trends.categories).toEqual([]);
  });

  it('despesa em subcategoria soma na categoria principal, com o nome e a cor dela', async () => {
    await entry(checkingId, marketId, 6860, '2026-11-20');
    await entry(checkingId, foodId, 3140, '2026-11-21');
    await entry(checkingId, homeId, 165000, '2026-10-05');
    await entry(otherAccountId, homeId, 99999, '2026-11-05', otherUserId);

    const trends = await getDashboardTrends(userId, { month: '2026-11' }, DAY);

    expect(trends.categories).toEqual(
      expect.arrayContaining([
        { id: foodId, name: 'Alimentação', color: '#E0A44A' },
        { id: homeId, name: 'Moradia', color: '#6E7FD9' },
      ]),
    );
    expect(trends.categories).toHaveLength(2);
    expect(trends.expenses).toEqual(
      expect.arrayContaining([
        { month: '2026-11', categoryId: foodId, amount: 10000 },
        { month: '2026-10', categoryId: homeId, amount: 165000 },
      ]),
    );
    expect(trends.expenses).toHaveLength(2);
    // A soma das categorias do mês é a despesa do mês
    expect(trends.months[11]!.expense).toBe(10000);
  });

  // Os gastos por categoria da visão geral leem só as linhas do mês da tela
  it('as despesas por categoria do mês da tela somam a despesa da visão geral, dentro e fora da janela', async () => {
    for (const date of ['2026-11-10', '2026-03-10', '2025-06-10', '2027-02-10']) {
      await entry(checkingId, marketId, 6860, date);
      await entry(savingsId, homeId, 165000, date);
      await entry(archivedId, foodId, 20000, date);
    }
    // Data futura no mês atual entra; transferência não
    await entry(checkingId, foodId, 3140, '2026-11-28');
    await transfer(checkingId, savingsId, 50000, '2026-11-15');

    for (const month of ['2026-11', '2026-03', '2025-06', '2027-02'] as const) {
      for (const accounts of [undefined, [checkingId]]) {
        const filters = { month, accounts };
        const trends = await getDashboardTrends(userId, filters, DAY);
        const overview = await getDashboardOverview(userId, filters, DAY);

        const rows = trends.expenses.filter((expense) => expense.month === month);
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.reduce((total, row) => total + row.amount, 0)).toBe(overview.expense);
      }
    }
    const current = await getDashboardTrends(userId, { month: '2026-11' }, DAY);
    expect(
      current.expenses.filter((expense) => expense.month === '2026-11').map((row) => row.amount),
    ).toEqual(expect.arrayContaining([30000, 165000]));
  });
});
