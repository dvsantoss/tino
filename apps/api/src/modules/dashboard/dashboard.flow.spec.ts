import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getDashboardFlow } from './dashboard.flow.js';
import { getDashboardOverview } from './dashboard.overview.js';

const DAY = '2026-11-22';

describe('getDashboardFlow', () => {
  const emails = [
    `flow-${crypto.randomUUID()}@test.local`,
    `flow-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let archivedId: string;
  let otherAccountId: string;
  let housingId: string;
  let foodId: string;
  let marketId: string;
  let deliveryId: string;
  let salaryId: string;
  let freelanceId: string;
  let bonusId: string;
  let otherCategoryId: string;
  const incomeIds = new Set<string>();

  function entry(
    accountId: string,
    categoryId: string,
    amount: number,
    date: string,
    owner = userId,
  ) {
    const type = incomeIds.has(categoryId) ? 'INCOME' : 'EXPENSE';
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

  const sum = (items: { amount: number }[]) =>
    items.reduce((total, item) => total + item.amount, 0);

  beforeEach(async () => {
    incomeIds.clear();
    const createUser = (email: string) =>
      prisma.user.create({ data: { name: 'A', email, passwordHash: 'x' } });
    userId = (await createUser(emails[0]!)).id;
    otherUserId = (await createUser(emails[1]!)).id;
    const createAccount = (owner: string, archived = false) =>
      prisma.account.create({
        data: {
          userId: owner,
          name: 'Conta',
          type: 'CHECKING',
          archivedAt: archived ? new Date() : null,
        },
      });
    checkingId = (await createAccount(userId)).id;
    savingsId = (await createAccount(userId)).id;
    archivedId = (await createAccount(userId, true)).id;
    otherAccountId = (await createAccount(otherUserId)).id;
    const createCategory = async (
      owner: string,
      name: string,
      type: 'INCOME' | 'EXPENSE',
      color: string,
      parentId?: string,
    ) => {
      const { id } = await prisma.category.create({
        data: { userId: owner, name, type, color, parentId },
      });
      if (type === 'INCOME') incomeIds.add(id);
      return id;
    };
    housingId = await createCategory(userId, 'Moradia', 'EXPENSE', '#6E7FD9');
    foodId = await createCategory(userId, 'Alimentação', 'EXPENSE', '#E0A44A');
    marketId = await createCategory(userId, 'Mercado', 'EXPENSE', '#E0A44A', foodId);
    deliveryId = await createCategory(userId, 'Delivery', 'EXPENSE', '#D9779C', foodId);
    salaryId = await createCategory(userId, 'Salário', 'INCOME', '#17794A');
    freelanceId = await createCategory(userId, 'Freelas', 'INCOME', '#17794A');
    bonusId = await createCategory(userId, 'Bônus', 'INCOME', '#17794A', salaryId);
    otherCategoryId = await createCategory(otherUserId, 'Moradia', 'EXPENSE', '#6E7FD9');
  });

  afterEach(async () => {
    await prisma.transaction.deleteMany({ where: { userId: { in: [userId, otherUserId] } } });
    await prisma.category.deleteMany({
      where: { userId: { in: [userId, otherUserId] }, parentId: { not: null } },
    });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('soma receitas por categoria principal, com a subcategoria na principal', async () => {
    await entry(checkingId, salaryId, 580000, '2026-11-05');
    await entry(checkingId, bonusId, 20000, '2026-11-05');
    await entry(checkingId, freelanceId, 105000, '2026-11-15');

    const { income } = await getDashboardFlow(userId, { month: '2026-11' });

    expect(income).toEqual([
      { id: salaryId, name: 'Salário', color: '#17794A', amount: 600000 },
      { id: freelanceId, name: 'Freelas', color: '#17794A', amount: 105000 },
    ]);
  });

  it('separa as despesas por principal e por subcategoria', async () => {
    await entry(checkingId, housingId, 165000, '2026-11-05');
    await entry(checkingId, marketId, 60000, '2026-11-06');
    await entry(checkingId, deliveryId, 30000, '2026-11-07');
    await entry(checkingId, foodId, 12040, '2026-11-08');

    const { expenses, subcategoryExpenses } = await getDashboardFlow(userId, { month: '2026-11' });

    expect(expenses).toEqual([
      { id: housingId, name: 'Moradia', color: '#6E7FD9', amount: 165000 },
      { id: foodId, name: 'Alimentação', color: '#E0A44A', amount: 102040 },
    ]);
    expect(subcategoryExpenses).toEqual([
      { id: housingId, name: 'Moradia', color: '#6E7FD9', amount: 165000 },
      { id: marketId, name: 'Mercado', color: '#E0A44A', amount: 60000 },
      { id: deliveryId, name: 'Delivery', color: '#D9779C', amount: 30000 },
      { id: foodId, name: 'Alimentação', color: '#E0A44A', amount: 12040 },
    ]);
  });

  it('bate com receitas e despesas da visão geral, com e sem filtro de contas', async () => {
    await entry(checkingId, salaryId, 580000, '2026-11-05');
    await entry(savingsId, freelanceId, 105000, '2026-11-15');
    await entry(archivedId, freelanceId, 10000, '2026-11-16');
    await entry(checkingId, housingId, 165000, '2026-11-05');
    await entry(savingsId, marketId, 2000, '2026-11-10');
    await entry(archivedId, foodId, 3000, '2026-11-12');
    // Depois de hoje, ainda no mês: entra
    await entry(checkingId, foodId, 9990, '2026-11-28');
    await entry(checkingId, salaryId, 50000, '2026-11-29');
    // Fora do mês, transferência e outro usuário: não entram
    await entry(checkingId, foodId, 5000, '2026-10-31');
    await entry(checkingId, salaryId, 5000, '2026-12-01');
    await transfer(checkingId, savingsId, 50000, '2026-11-04');
    await entry(otherAccountId, otherCategoryId, 7000, '2026-11-03', otherUserId);

    for (const accounts of [undefined, [checkingId], [savingsId, otherAccountId]]) {
      const flow = await getDashboardFlow(userId, { month: '2026-11', accounts });
      const overview = await getDashboardOverview(userId, { month: '2026-11', accounts }, DAY);

      expect(sum(flow.income)).toBe(overview.income);
      expect(sum(flow.expenses)).toBe(overview.expense);
      expect(sum(flow.subcategoryExpenses)).toBe(overview.expense);
    }
  });

  it('só considera as contas escolhidas; sem filtro, a arquivada entra', async () => {
    await entry(checkingId, housingId, 1000, '2026-11-05');
    await entry(archivedId, housingId, 500, '2026-11-05');

    const all = await getDashboardFlow(userId, { month: '2026-11' });
    const chosen = await getDashboardFlow(userId, { month: '2026-11', accounts: [checkingId] });

    expect(all.expenses[0]!.amount).toBe(1500);
    expect(chosen.expenses[0]!.amount).toBe(1000);
  });

  it('ordena do maior para o menor, empate por nome, e deixa fora o que não tem valor', async () => {
    await entry(checkingId, housingId, 1000, '2026-11-05');
    await entry(checkingId, foodId, 1000, '2026-11-05');

    const { income, expenses } = await getDashboardFlow(userId, { month: '2026-11' });

    expect(expenses.map((item) => item.name)).toEqual(['Alimentação', 'Moradia']);
    expect(income).toEqual([]);
  });

  it('não mostra dados de outro usuário', async () => {
    await entry(otherAccountId, otherCategoryId, 7000, '2026-11-03', otherUserId);

    const flow = await getDashboardFlow(userId, {
      month: '2026-11',
      accounts: [otherAccountId],
    });

    expect(flow).toEqual({ month: '2026-11', income: [], expenses: [], subcategoryExpenses: [] });
  });
});
