import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getDashboardDaily } from './dashboard.daily.js';
import { getDashboardOverview } from './dashboard.overview.js';

const DAY = '2026-11-22';

describe('getDashboardDaily', () => {
  const emails = [
    `daily-${crypto.randomUUID()}@test.local`,
    `daily-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let archivedId: string;
  let otherAccountId: string;
  let foodId: string;
  let marketId: string;
  let salaryId: string;
  let otherCategoryId: string;

  function entry(
    accountId: string,
    categoryId: string,
    amount: number,
    date: string,
    options: { owner?: string; description?: string; createdAt?: Date } = {},
  ) {
    const type = categoryId === salaryId ? 'INCOME' : 'EXPENSE';
    return prisma.transaction.create({
      data: {
        userId: options.owner ?? userId,
        accountId,
        categoryId,
        type,
        amount: type === 'INCOME' ? amount : -amount,
        date: new Date(date),
        description: options.description ?? 'x',
        createdAt: options.createdAt,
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

  const amountOn = (days: { date: string; amount: number }[], date: string) =>
    days.find((item) => item.date === date)?.amount;

  beforeEach(async () => {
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
    const createCategory = (
      owner: string,
      name: string,
      type: 'INCOME' | 'EXPENSE',
      parentId?: string,
    ) =>
      prisma.category.create({ data: { userId: owner, name, type, color: '#000000', parentId } });
    foodId = (await createCategory(userId, 'Alimentação', 'EXPENSE')).id;
    marketId = (await createCategory(userId, 'Mercado', 'EXPENSE', foodId)).id;
    salaryId = (await createCategory(userId, 'Salário', 'INCOME')).id;
    otherCategoryId = (await createCategory(otherUserId, 'Moradia', 'EXPENSE')).id;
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

  it('devolve todos os dias do mês, em ordem, com zero nos dias sem despesa', async () => {
    await entry(checkingId, foodId, 6490, '2026-11-01');
    await entry(checkingId, foodId, 3250, '2026-11-01');

    const daily = await getDashboardDaily(userId, { month: '2026-11' }, DAY);

    expect(daily).toMatchObject({ month: '2026-11', today: DAY });
    expect(daily.days).toHaveLength(30);
    expect(daily.days[0]).toEqual({ date: '2026-11-01', amount: 9740 });
    expect(daily.days[1]).toEqual({ date: '2026-11-02', amount: 0 });
    expect(daily.days.at(-1)!.date).toBe('2026-11-30');
  });

  it('soma subcategorias e deixa receitas e transferências de fora', async () => {
    await entry(checkingId, marketId, 4580, '2026-11-04');
    await entry(checkingId, foodId, 1000, '2026-11-04');
    await entry(checkingId, salaryId, 685000, '2026-11-04');
    await transfer(checkingId, savingsId, 50000, '2026-11-04');

    const { days } = await getDashboardDaily(userId, { month: '2026-11' }, DAY);

    expect(amountOn(days, '2026-11-04')).toBe(5580);
  });

  it('a soma dos dias é a despesa da visão geral, com e sem filtro de contas', async () => {
    await entry(checkingId, foodId, 11800, '2026-11-03');
    await entry(savingsId, marketId, 2000, '2026-11-10');
    await entry(archivedId, foodId, 3000, '2026-11-12');
    await entry(checkingId, foodId, 9990, '2026-11-28');
    await entry(checkingId, foodId, 5000, '2026-10-31');
    await entry(otherAccountId, otherCategoryId, 7000, '2026-11-03', { owner: otherUserId });

    for (const accounts of [undefined, [checkingId], [savingsId, otherAccountId]]) {
      const filters = { month: '2026-11', accounts };
      const daily = await getDashboardDaily(userId, filters, DAY);
      const overview = await getDashboardOverview(userId, filters, DAY);
      const sum = daily.days.reduce((total, item) => total + item.amount, 0);

      expect(sum).toBe(overview.expense);
    }
  });

  it('com contas escolhidas, só elas; sem filtro, a conta arquivada entra', async () => {
    await entry(checkingId, foodId, 1000, '2026-11-05');
    await entry(savingsId, foodId, 2000, '2026-11-05');
    await entry(archivedId, foodId, 4000, '2026-11-05');

    const all = await getDashboardDaily(userId, { month: '2026-11' }, DAY);
    const chosen = await getDashboardDaily(
      userId,
      { month: '2026-11', accounts: [savingsId] },
      DAY,
    );

    expect(amountOn(all.days, '2026-11-05')).toBe(7000);
    expect(amountOn(chosen.days, '2026-11-05')).toBe(2000);
  });

  it('ignora despesas de outro usuário, mesmo com a conta dele no filtro', async () => {
    await entry(otherAccountId, otherCategoryId, 7000, '2026-11-03', { owner: otherUserId });

    const daily = await getDashboardDaily(
      userId,
      { month: '2026-11', accounts: [otherAccountId] },
      DAY,
    );

    expect(daily.days.every((item) => item.amount === 0)).toBe(true);
    expect(daily.peak).toBeNull();
  });

  it('despesa futura aparece no dia dela, mas não vira pico', async () => {
    await entry(checkingId, foodId, 165000, '2026-11-05', { description: 'Aluguel' });
    await entry(checkingId, foodId, 999999, '2026-11-28', { description: 'Viagem' });

    const daily = await getDashboardDaily(userId, { month: '2026-11' }, DAY);

    expect(amountOn(daily.days, '2026-11-28')).toBe(999999);
    expect(daily.peak).toEqual({ date: '2026-11-05', amount: 165000, description: 'Aluguel' });
  });

  it('o pico de hoje conta como passado', async () => {
    await entry(checkingId, foodId, 1000, '2026-11-05');
    await entry(checkingId, foodId, 52000, DAY, { description: 'Mercado do mês' });

    const { peak } = await getDashboardDaily(userId, { month: '2026-11' }, DAY);

    expect(peak).toEqual({ date: DAY, amount: 52000, description: 'Mercado do mês' });
  });

  it('empate de dias fica com o mais cedo', async () => {
    await entry(checkingId, foodId, 3000, '2026-11-14', { description: 'Depois' });
    await entry(checkingId, foodId, 3000, '2026-11-07', { description: 'Antes' });

    const { peak } = await getDashboardDaily(userId, { month: '2026-11' }, DAY);

    expect(peak).toMatchObject({ date: '2026-11-07', description: 'Antes' });
  });

  it('a descrição é a da maior despesa do dia; no empate, a lançada primeiro', async () => {
    await entry(checkingId, foodId, 500, '2026-11-09', { description: 'Café' });
    await entry(checkingId, foodId, 8000, '2026-11-09', {
      description: 'Farmácia',
      createdAt: new Date('2026-11-09T15:00:00Z'),
    });
    await entry(checkingId, marketId, 8000, '2026-11-09', {
      description: 'Feira',
      createdAt: new Date('2026-11-09T12:00:00Z'),
    });

    const { peak } = await getDashboardDaily(userId, { month: '2026-11' }, DAY);

    expect(peak).toEqual({ date: '2026-11-09', amount: 16500, description: 'Feira' });
  });

  it('sem despesa até hoje, ou num mês futuro, não há pico', async () => {
    await entry(checkingId, foodId, 1000, '2026-11-25');
    await entry(checkingId, foodId, 1000, '2026-12-03');

    const current = await getDashboardDaily(userId, { month: '2026-11' }, DAY);
    const future = await getDashboardDaily(userId, { month: '2026-12' }, DAY);

    expect(current.peak).toBeNull();
    expect(future.peak).toBeNull();
    expect(future.days).toHaveLength(31);
  });

  it('num mês passado, o pico olha o mês inteiro', async () => {
    await entry(checkingId, foodId, 1000, '2026-10-02');
    await entry(checkingId, foodId, 9000, '2026-10-31', { description: 'Fatura' });

    const { peak, days } = await getDashboardDaily(userId, { month: '2026-10' }, DAY);

    expect(days).toHaveLength(31);
    expect(peak).toEqual({ date: '2026-10-31', amount: 9000, description: 'Fatura' });
  });
});
