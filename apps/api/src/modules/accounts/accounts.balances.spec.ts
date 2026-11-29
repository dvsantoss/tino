import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { balanceHistoryDates, getAccountBalances } from './accounts.balances.js';

const DAY = '2026-11-28';

describe('balanceHistoryDates', () => {
  it('traz os fins dos 6 meses anteriores e o dia', () => {
    expect(balanceHistoryDates(DAY)).toEqual([
      '2026-05-31',
      '2026-06-30',
      '2026-07-31',
      '2026-08-31',
      '2026-09-30',
      '2026-10-31',
      '2026-11-28',
    ]);
  });

  it('acerta fevereiro e a virada de ano', () => {
    expect(balanceHistoryDates('2028-03-10').slice(0, 2)).toEqual(['2027-09-30', '2027-10-31']);
    expect(balanceHistoryDates('2028-03-10').slice(-3)).toEqual([
      '2028-01-31',
      '2028-02-29',
      '2028-03-10',
    ]);
    expect(balanceHistoryDates('2026-01-15')[5]).toBe('2025-12-31');
  });
});

describe('getAccountBalances', () => {
  const emails = [
    `balances-${crypto.randomUUID()}@test.local`,
    `balances-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let emptyId: string;

  const accounts = () => [
    { id: checkingId, initialBalance: 10000 },
    { id: savingsId, initialBalance: 50000 },
    { id: emptyId, initialBalance: 700 },
  ];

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
    const create = (name: string) =>
      prisma.account.create({ data: { userId, name, type: 'CHECKING', initialBalance: 0 } });
    [checkingId, savingsId, emptyId] = (
      await Promise.all([create('Corrente'), create('Reserva'), create('Vazia')])
    ).map((account) => account.id) as [string, string, string];
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('soma receitas e despesas ao saldo inicial', async () => {
    await transaction(userId, checkingId, 'INCOME', 5000, '2026-11-10');
    await transaction(userId, checkingId, 'EXPENSE', -3000, '2026-11-28');

    const result = await getAccountBalances(userId, accounts(), DAY);

    expect(result.get(checkingId)!.balance).toBe(12000);
    expect(result.get(checkingId)!.lastTransactionDate).toBe('2026-11-28');
  });

  it('a transferência tira de uma conta e põe na outra', async () => {
    await transaction(userId, checkingId, 'TRANSFER', -20000, '2026-11-15');
    await transaction(userId, savingsId, 'TRANSFER', 20000, '2026-11-15');

    const result = await getAccountBalances(userId, accounts(), DAY);

    expect(result.get(checkingId)!.balance).toBe(-10000);
    expect(result.get(savingsId)!.balance).toBe(70000);
  });

  it('deixa de fora a transação futura, do saldo e do "atualizado"', async () => {
    await transaction(userId, checkingId, 'EXPENSE', -1000, '2026-11-20');
    await transaction(userId, checkingId, 'EXPENSE', -9000, '2026-11-29');

    const result = await getAccountBalances(userId, accounts(), DAY);

    expect(result.get(checkingId)!.balance).toBe(9000);
    expect(result.get(checkingId)!.lastTransactionDate).toBe('2026-11-20');
  });

  it('acumula o histórico e termina no saldo', async () => {
    await transaction(userId, checkingId, 'INCOME', 1000, '2026-06-10');
    await transaction(userId, checkingId, 'EXPENSE', -400, '2026-09-30');
    await transaction(userId, checkingId, 'INCOME', 200, '2026-11-02');

    const { balanceHistory, balance } = (await getAccountBalances(userId, accounts(), DAY)).get(
      checkingId,
    )!;

    expect(balanceHistory).toEqual([10000, 11000, 11000, 11000, 10600, 10600, 10800]);
    expect(balanceHistory.at(-1)).toBe(balance);
  });

  it('conta sem transações fica com o saldo inicial', async () => {
    const result = (await getAccountBalances(userId, accounts(), DAY)).get(emptyId)!;

    expect(result.balance).toBe(700);
    expect(result.balanceHistory).toEqual(Array(7).fill(700));
    expect(result.lastTransactionDate).toBeNull();
  });

  it('ignora a transação de outro usuário na mesma conta', async () => {
    await transaction(otherUserId, checkingId, 'EXPENSE', -5000, '2026-11-20');

    const result = (await getAccountBalances(userId, accounts(), DAY)).get(checkingId)!;

    expect(result.balance).toBe(10000);
    expect(result.lastTransactionDate).toBeNull();
  });

  it('sem contas, devolve vazio', async () => {
    expect((await getAccountBalances(userId, [], DAY)).size).toBe(0);
  });
});
