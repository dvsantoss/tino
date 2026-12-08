import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getCategoryHistory } from './transactions.history.js';

describe('getCategoryHistory', () => {
  const emails = [
    `history-${crypto.randomUUID()}@test.local`,
    `history-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let accountId: string;
  let otherAccountId: string;
  let leisureId: string;
  let showsId: string;
  let foodId: string;
  let freelaId: string;

  function category(
    owner: string,
    name: string,
    type: 'INCOME' | 'EXPENSE',
    parentId: string | null = null,
  ) {
    return prisma.category.create({
      data: { userId: owner, name, type, color: '#D9779C', parentId },
    });
  }

  function transaction(
    owner: string,
    account: string,
    categoryId: string,
    type: 'INCOME' | 'EXPENSE',
    amount: number,
    date: string,
  ) {
    return prisma.transaction.create({
      data: {
        userId: owner,
        accountId: account,
        categoryId,
        type,
        amount,
        date: new Date(date),
        description: 'x',
      },
    });
  }

  beforeEach(async () => {
    const createUser = (email: string) =>
      prisma.user.create({ data: { name: 'A', email, passwordHash: 'x' } });
    userId = (await createUser(emails[0]!)).id;
    otherUserId = (await createUser(emails[1]!)).id;
    const createAccount = (owner: string) =>
      prisma.account.create({ data: { userId: owner, name: 'Corrente', type: 'CHECKING' } });
    accountId = (await createAccount(userId)).id;
    otherAccountId = (await createAccount(otherUserId)).id;
    leisureId = (await category(userId, 'Lazer', 'EXPENSE')).id;
    showsId = (await category(userId, 'Shows', 'EXPENSE', leisureId)).id;
    foodId = (await category(userId, 'Alimentação', 'EXPENSE')).id;
    freelaId = (await category(userId, 'Freela', 'INCOME')).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('traz os 6 meses que terminam no mês da transação, do mais antigo ao mais novo', async () => {
    const history = await getCategoryHistory(userId, {
      categoryId: leisureId,
      type: 'EXPENSE',
      date: '2026-02-10',
    });

    expect(history.name).toBe('Lazer');
    expect(history.color).toBe('#D9779C');
    expect(history.months.map(({ month }) => month)).toEqual([
      '2025-09-01',
      '2025-10-01',
      '2025-11-01',
      '2025-12-01',
      '2026-01-01',
      '2026-02-01',
    ]);
    expect(history.months.every(({ total }) => total === 0)).toBe(true);
  });

  it('soma a categoria principal e as subcategorias, sem sinal', async () => {
    await transaction(userId, accountId, leisureId, 'EXPENSE', -10000, '2026-11-01');
    await transaction(userId, accountId, showsId, 'EXPENSE', -38000, '2026-11-21');
    await transaction(userId, accountId, showsId, 'EXPENSE', -5000, '2026-10-31');

    // Aberto pela subcategoria, o histórico é o da principal
    const history = await getCategoryHistory(userId, {
      categoryId: showsId,
      type: 'EXPENSE',
      date: '2026-11-21',
    });

    expect(history.name).toBe('Lazer');
    expect(history.months.at(-1)).toEqual({ month: '2026-11-01', total: 48000 });
    expect(history.months.at(-2)).toEqual({ month: '2026-10-01', total: 5000 });
  });

  it('deixa de fora outras categorias, outros tipos, meses fora da janela e outro usuário', async () => {
    await transaction(userId, accountId, foodId, 'EXPENSE', -7000, '2026-11-10');
    await transaction(userId, accountId, freelaId, 'INCOME', 9000, '2026-11-10');
    await transaction(userId, accountId, leisureId, 'EXPENSE', -1000, '2026-05-31');
    await transaction(userId, accountId, leisureId, 'EXPENSE', -2000, '2026-12-01');
    const otherLeisure = await category(otherUserId, 'Lazer', 'EXPENSE');
    await transaction(otherUserId, otherAccountId, otherLeisure.id, 'EXPENSE', -3000, '2026-11-10');

    const history = await getCategoryHistory(userId, {
      categoryId: leisureId,
      type: 'EXPENSE',
      date: '2026-11-21',
    });

    expect(history.months.every(({ total }) => total === 0)).toBe(true);
  });

  it('soma receitas pelo valor positivo', async () => {
    await transaction(userId, accountId, freelaId, 'INCOME', 105000, '2026-11-15');

    const history = await getCategoryHistory(userId, {
      categoryId: freelaId,
      type: 'INCOME',
      date: '2026-11-15',
    });

    expect(history.months.at(-1)?.total).toBe(105000);
  });
});
