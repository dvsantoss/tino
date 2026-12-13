import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getNetWorthHistory } from '@modules/accounts/accounts.net-worth.js';
import { prisma } from '@shared/database/prisma.js';

import { getDashboardOverview, overviewEndDate } from './dashboard.overview.js';

const DAY = '2026-11-22';

describe('getDashboardOverview', () => {
  const emails = [
    `overview-${crypto.randomUUID()}@test.local`,
    `overview-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let archivedId: string;
  let otherAccountId: string;
  let foodId: string;
  let salaryId: string;

  type Kind = 'INCOME' | 'EXPENSE';

  function entry(accountId: string, type: Kind, amount: number, date: string, owner = userId) {
    return prisma.transaction.create({
      data: {
        userId: owner,
        accountId,
        categoryId: type === 'INCOME' ? salaryId : foodId,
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
    await prisma.transaction.createMany({
      data: [leg(fromId, -amount), leg(toId, amount)],
    });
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
    foodId = (
      await prisma.category.create({
        data: { userId, name: 'Alimentação', type: 'EXPENSE', color: '#E0A44A' },
      })
    ).id;
    salaryId = (
      await prisma.category.create({
        data: { userId, name: 'Salário', type: 'INCOME', color: '#17794A' },
      })
    ).id;
  });

  afterEach(async () => {
    await prisma.transaction.deleteMany({ where: { userId: { in: [userId, otherUserId] } } });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('dá o saldo do início do mês e de hoje, igual ao patrimônio, sem a transação futura', async () => {
    await entry(checkingId, 'INCOME', 300000, '2026-10-05');
    await entry(checkingId, 'EXPENSE', 50000, '2026-11-10');
    await entry(checkingId, 'INCOME', 685000, '2026-11-15');
    await entry(checkingId, 'EXPENSE', 99000, '2026-11-28');

    const result = await getDashboardOverview(userId, { month: '2026-11' }, DAY);
    const netWorth = await getNetWorthHistory(userId, DAY);

    expect(result).toMatchObject({
      month: '2026-11',
      today: DAY,
      filtered: false,
      hasTransactions: true,
      balance: { start: 900000, end: 1535000, endDate: DAY },
    });
    expect(result.accountIds.sort()).toEqual([checkingId, savingsId].sort());
    expect(result.balance.end).toBe(netWorth.at(-1)!.amount);
  });

  it('no mês passado vai do fim do anterior ao último dia; no futuro, termina hoje', async () => {
    await entry(checkingId, 'INCOME', 300000, '2026-10-05');
    await entry(checkingId, 'EXPENSE', 50000, '2026-11-10');

    const past = await getDashboardOverview(userId, { month: '2026-10' }, DAY);
    const future = await getDashboardOverview(userId, { month: '2027-01' }, DAY);

    expect(past.balance).toEqual({ start: 600000, end: 900000, endDate: '2026-10-31' });
    expect(future.balance.endDate).toBe(DAY);
    expect(future.balance.end).toBe(850000);
  });

  it('soma receitas e despesas do mês inteiro, inclusive o futuro, sem transferências', async () => {
    await entry(checkingId, 'INCOME', 685000, '2026-11-05');
    await entry(checkingId, 'EXPENSE', 400000, '2026-11-10');
    await entry(savingsId, 'EXPENSE', 31240, '2026-11-29');
    await transfer(checkingId, savingsId, 100000, '2026-11-12');

    const result = await getDashboardOverview(userId, { month: '2026-11' }, DAY);

    expect(result.income).toBe(685000);
    expect(result.expense).toBe(431240);
  });

  it('traz os 6 meses anteriores, do mais antigo ao mais recente, com zero nos vazios', async () => {
    await entry(checkingId, 'INCOME', 580000, '2026-10-05');
    await entry(checkingId, 'EXPENSE', 454890, '2026-10-20');
    await entry(checkingId, 'INCOME', 1000, '2026-05-31');
    await entry(checkingId, 'INCOME', 2000, '2026-04-30');

    const result = await getDashboardOverview(userId, { month: '2026-11' }, DAY);

    expect(result.history.map((item) => item.month)).toEqual([
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
    ]);
    expect(result.history[0]).toEqual({ month: '2026-05', income: 1000, expense: 0 });
    expect(result.history.at(-1)).toEqual({ month: '2026-10', income: 580000, expense: 454890 });
  });

  it('com filtro, saldo e fluxos consideram só as contas escolhidas', async () => {
    await entry(checkingId, 'INCOME', 685000, '2026-11-05');
    await entry(savingsId, 'EXPENSE', 20000, '2026-11-06');

    const result = await getDashboardOverview(
      userId,
      { month: '2026-11', accounts: [savingsId] },
      DAY,
    );

    expect(result).toMatchObject({
      accountIds: [savingsId],
      filtered: true,
      balance: { start: 500000, end: 480000 },
      income: 0,
      expense: 20000,
    });
  });

  it('a transferência para uma conta fora do filtro muda o saldo, mas não os fluxos', async () => {
    await transfer(savingsId, checkingId, 100000, '2026-11-12');

    const result = await getDashboardOverview(
      userId,
      { month: '2026-11', accounts: [savingsId] },
      DAY,
    );

    expect(result.balance).toMatchObject({ start: 500000, end: 400000 });
    expect(result.income).toBe(0);
    expect(result.expense).toBe(0);
  });

  it('ignora no filtro a conta arquivada, a de outro usuário e a inexistente', async () => {
    const result = await getDashboardOverview(
      userId,
      { month: '2026-11', accounts: [archivedId, otherAccountId, crypto.randomUUID()] },
      DAY,
    );

    expect(result.filtered).toBe(false);
    expect(result.accountIds.sort()).toEqual([checkingId, savingsId].sort());
    expect(result.balance.end).toBe(600000);
  });

  it('sem filtro, a conta arquivada fica fora do saldo e dentro dos fluxos', async () => {
    await entry(archivedId, 'EXPENSE', 15000, '2026-11-03');

    const result = await getDashboardOverview(userId, { month: '2026-11' }, DAY);

    expect(result.balance.end).toBe(600000);
    expect(result.expense).toBe(15000);
  });

  it('nunca soma transações de outro usuário', async () => {
    await entry(otherAccountId, 'INCOME', 999900, '2026-11-05', otherUserId);

    const result = await getDashboardOverview(userId, { month: '2026-11' }, DAY);

    expect(result).toMatchObject({ income: 0, hasTransactions: false });
    expect(result.balance.end).toBe(600000);
  });

  it('sem conta ativa, devolve lista vazia e saldo zero', async () => {
    await prisma.account.updateMany({ where: { userId }, data: { archivedAt: new Date() } });

    const result = await getDashboardOverview(userId, { month: '2026-11' }, DAY);

    expect(result.accountIds).toEqual([]);
    expect(result.balance).toMatchObject({ start: 0, end: 0 });
  });
});

describe('overviewEndDate', () => {
  it.each([
    ['2026-10', '2026-10-31'],
    ['2026-11', DAY],
    ['2026-12', DAY],
  ])('em %s, com hoje em 22/11, vai até %s', (month, expected) => {
    expect(overviewEndDate(month, DAY)).toBe(expected);
  });
});
