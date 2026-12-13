import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getDashboardAccounts } from './dashboard.accounts.js';
import { getDashboardOverview } from './dashboard.overview.js';

const DAY = '2026-11-22';

describe('getDashboardAccounts', () => {
  const emails = [
    `accounts-${crypto.randomUUID()}@test.local`,
    `accounts-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let cardId: string;
  let archivedId: string;
  let otherAccountId: string;
  let categoryId: string;
  let otherCategoryId: string;

  function expense(accountId: string, amount: number, date: string, owner = userId) {
    // Outro usuário lança numa categoria dele
    const ownCategory = owner === userId ? categoryId : otherCategoryId;
    return prisma.transaction.create({
      data: {
        userId: owner,
        accountId,
        categoryId: ownCategory,
        type: 'EXPENSE',
        amount: -amount,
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
    const createAccount = (
      owner: string,
      name: string,
      type: 'CHECKING' | 'SAVINGS' | 'CREDIT_CARD',
      initialBalance: number,
      archived = false,
    ) =>
      prisma.account.create({
        data: {
          userId: owner,
          name,
          type,
          initialBalance,
          archivedAt: archived ? new Date() : null,
        },
      });
    checkingId = (await createAccount(userId, 'Conta corrente', 'CHECKING', 500000)).id;
    savingsId = (await createAccount(userId, 'Reserva', 'SAVINGS', 1000000)).id;
    cardId = (await createAccount(userId, 'Cartão', 'CREDIT_CARD', 0)).id;
    archivedId = (await createAccount(userId, 'Antiga', 'CHECKING', 70000, true)).id;
    otherAccountId = (await createAccount(otherUserId, 'Outra', 'CHECKING', 90000)).id;
    categoryId = (
      await prisma.category.create({
        data: { userId, name: 'Mercado', type: 'EXPENSE', color: '#E0A44A' },
      })
    ).id;
    otherCategoryId = (
      await prisma.category.create({
        data: { userId: otherUserId, name: 'Mercado', type: 'EXPENSE', color: '#E0A44A' },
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

  it('dá o saldo de cada conta ativa até hoje, com transferências e sem o futuro', async () => {
    await expense(checkingId, 6860, '2026-11-20');
    await expense(checkingId, 99999, '2026-11-28');
    await expense(cardId, 128490, '2026-11-10');
    await transfer(checkingId, savingsId, 85000, '2026-11-05');

    const result = await getDashboardAccounts(userId, { month: '2026-11' }, DAY);

    expect(result).toEqual({
      month: '2026-11',
      endDate: DAY,
      accounts: [
        { id: checkingId, name: 'Conta corrente', type: 'CHECKING', balance: 408140 },
        { id: savingsId, name: 'Reserva', type: 'SAVINGS', balance: 1085000 },
        { id: cardId, name: 'Cartão', type: 'CREDIT_CARD', balance: -128490 },
      ],
    });
  });

  it('num mês passado, dá o saldo do último dia, sem o que veio depois', async () => {
    await expense(checkingId, 1000, '2026-10-31');
    await expense(checkingId, 2000, '2026-11-01');

    const result = await getDashboardAccounts(userId, { month: '2026-10' }, DAY);

    expect(result.endDate).toBe('2026-10-31');
    expect(result.accounts.find(({ id }) => id === checkingId)?.balance).toBe(499000);
  });

  it.each([
    ['2026-11', undefined],
    ['2026-10', undefined],
    ['2026-11', 'filter'],
  ])('em %s (%s), a soma é o saldo total da visão geral', async (month, filter) => {
    await expense(checkingId, 6860, '2026-10-20');
    await expense(cardId, 12345, '2026-11-02');
    await expense(archivedId, 5000, '2026-11-03');
    await transfer(checkingId, savingsId, 85000, '2026-11-05');
    const accounts = filter ? [checkingId, cardId] : undefined;

    const [result, overview] = await Promise.all([
      getDashboardAccounts(userId, { month, accounts }, DAY),
      getDashboardOverview(userId, { month, accounts }, DAY),
    ]);

    const total = result.accounts.reduce((sum, { balance }) => sum + balance, 0);
    expect(total).toBe(overview.balance.end);
  });

  it('com filtro, só as contas escolhidas; arquivada e de outro usuário ficam fora', async () => {
    const result = await getDashboardAccounts(
      userId,
      { month: '2026-11', accounts: [savingsId, archivedId, otherAccountId] },
      DAY,
    );

    expect(result.accounts.map(({ id }) => id)).toEqual([savingsId]);
  });

  it('sem filtro, a arquivada fica fora; conta sem transação tem o saldo inicial', async () => {
    const result = await getDashboardAccounts(userId, { month: '2026-11' }, DAY);

    expect(result.accounts.map(({ id, balance }) => [id, balance])).toEqual([
      [checkingId, 500000],
      [savingsId, 1000000],
      [cardId, 0],
    ]);
  });

  it('nunca soma transações de outro usuário', async () => {
    await expense(otherAccountId, 3000, '2026-11-10', otherUserId);

    const result = await getDashboardAccounts(userId, { month: '2026-11' }, DAY);

    expect(result.accounts.map(({ id }) => id)).not.toContain(otherAccountId);
  });

  it('sem conta ativa, devolve lista vazia', async () => {
    await prisma.account.updateMany({ where: { userId }, data: { archivedAt: new Date() } });

    const result = await getDashboardAccounts(userId, { month: '2026-11' }, DAY);

    expect(result.accounts).toEqual([]);
  });
});
