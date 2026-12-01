import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getNetWorthHistory, netWorthHistoryDates } from './accounts.net-worth.js';

const DAY = '2026-11-28';

describe('netWorthHistoryDates', () => {
  it('traz os fins dos 11 meses anteriores e o dia', () => {
    expect(netWorthHistoryDates(DAY)).toEqual([
      '2025-12-31',
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
      '2026-05-31',
      '2026-06-30',
      '2026-07-31',
      '2026-08-31',
      '2026-09-30',
      '2026-10-31',
      '2026-11-28',
    ]);
  });

  it('acerta fevereiro bissexto e a virada de ano', () => {
    const dates = netWorthHistoryDates('2028-03-10');

    expect(dates).toHaveLength(12);
    expect(dates[0]).toBe('2027-04-30');
    expect(dates[10]).toBe('2028-02-29');
    expect(dates[11]).toBe('2028-03-10');
    expect(netWorthHistoryDates('2026-01-15')[10]).toBe('2025-12-31');
  });
});

describe('getNetWorthHistory', () => {
  const emails = [
    `net-worth-${crypto.randomUUID()}@test.local`,
    `net-worth-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let archivedId: string;

  function transaction(
    owner: string,
    accountId: string,
    type: 'INCOME' | 'EXPENSE' | 'TRANSFER',
    amount: number,
    date: string,
  ) {
    return prisma.transaction.create({
      data: { userId: owner, accountId, type, amount, date: new Date(date), description: 'x' },
    });
  }

  beforeEach(async () => {
    userId = (
      await prisma.user.create({ data: { name: 'A', email: emails[0]!, passwordHash: 'x' } })
    ).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'B', email: emails[1]!, passwordHash: 'x' } })
    ).id;
    const create = (name: string, initialBalance: number, archivedAt: Date | null = null) =>
      prisma.account.create({
        data: { userId, name, type: 'CHECKING', initialBalance, archivedAt },
      });
    [checkingId, savingsId, archivedId] = (
      await Promise.all([
        create('Corrente', 10000),
        create('Reserva', 50000),
        create('Arquivada', 90000, new Date()),
      ])
    ).map((account) => account.id) as [string, string, string];
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('sem transações a série é constante no saldo inicial das contas ativas', async () => {
    const points = await getNetWorthHistory(userId, DAY);

    expect(points).toHaveLength(12);
    expect(points.map((point) => point.amount)).toEqual(Array(12).fill(60000));
    expect(points[0]?.date).toBe('2025-12-31');
    expect(points.at(-1)?.date).toBe(DAY);
  });

  it('acumula as transações até a data de cada ponto', async () => {
    await transaction(userId, checkingId, 'INCOME', 1000, '2026-01-10');
    await transaction(userId, savingsId, 'EXPENSE', -400, '2026-05-31');
    await transaction(userId, checkingId, 'INCOME', 200, '2026-11-02');

    const amounts = (await getNetWorthHistory(userId, DAY)).map((point) => point.amount);

    expect(amounts).toEqual([
      60000, 61000, 61000, 61000, 61000, 60600, 60600, 60600, 60600, 60600, 60600, 60800,
    ]);
  });

  it('a transferência entre contas não muda o patrimônio', async () => {
    await transaction(userId, checkingId, 'TRANSFER', -20000, '2026-06-15');
    await transaction(userId, savingsId, 'TRANSFER', 20000, '2026-06-15');

    const amounts = (await getNetWorthHistory(userId, DAY)).map((point) => point.amount);

    expect(amounts).toEqual(Array(12).fill(60000));
  });

  it('deixa de fora a transação futura, inclusive do último ponto', async () => {
    await transaction(userId, checkingId, 'EXPENSE', -1000, '2026-11-20');
    await transaction(userId, checkingId, 'EXPENSE', -9000, '2026-11-29');

    const points = await getNetWorthHistory(userId, DAY);

    expect(points.at(-1)?.amount).toBe(59000);
    expect(points.at(-2)?.amount).toBe(60000);
  });

  it('deixa de fora a conta arquivada, com saldo inicial e transações', async () => {
    await transaction(userId, archivedId, 'INCOME', 5000, '2026-03-10');

    const amounts = (await getNetWorthHistory(userId, DAY)).map((point) => point.amount);

    expect(amounts).toEqual(Array(12).fill(60000));
  });

  it('ignora o saldo e as transações de outro usuário', async () => {
    await prisma.account.create({
      data: { userId: otherUserId, name: 'Outra', type: 'CHECKING', initialBalance: 777 },
    });
    await transaction(otherUserId, checkingId, 'EXPENSE', -5000, '2026-11-20');

    const amounts = (await getNetWorthHistory(userId, DAY)).map((point) => point.amount);

    expect(amounts).toEqual(Array(12).fill(60000));
  });

  it('usuário sem contas tem série zerada', async () => {
    const points = await getNetWorthHistory(otherUserId, DAY);

    expect(points.map((point) => point.amount)).toEqual(Array(12).fill(0));
  });
});
