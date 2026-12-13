import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

import { getDashboardRecent } from './dashboard.recent.js';

const DAY = '2026-11-22';

describe('getDashboardRecent', () => {
  const emails = [
    `recent-${crypto.randomUUID()}@test.local`,
    `recent-other-${crypto.randomUUID()}@test.local`,
  ];
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let walletId: string;
  let archivedId: string;
  let otherAccountId: string;
  let foodId: string;
  let marketId: string;
  let freelanceId: string;
  let otherCategoryId: string;

  // Lançadas em sequência: o createdAt desempata a mesma data
  async function entry(
    description: string,
    date: string,
    amount: number,
    { accountId = checkingId, categoryId = foodId, owner = userId } = {},
  ) {
    const income = categoryId === freelanceId;
    const { id } = await prisma.transaction.create({
      data: {
        userId: owner,
        accountId,
        categoryId,
        type: income ? 'INCOME' : 'EXPENSE',
        amount: income ? amount : -amount,
        date: new Date(date),
        description,
      },
    });
    return id;
  }

  async function transfer(fromId: string, toId: string, amount: number, date: string) {
    const transferId = crypto.randomUUID();
    const leg = (accountId: string, signed: number) => ({
      userId,
      accountId,
      type: 'TRANSFER' as const,
      amount: signed,
      date: new Date(date),
      description: 'Para a carteira',
      transferId,
    });
    await prisma.transaction.createMany({ data: [leg(fromId, -amount), leg(toId, amount)] });
  }

  const descriptions = (items: { description: string }[]) =>
    items.map(({ description }) => description);

  beforeEach(async () => {
    const createUser = (email: string) =>
      prisma.user.create({ data: { name: 'A', email, passwordHash: 'x' } });
    userId = (await createUser(emails[0]!)).id;
    otherUserId = (await createUser(emails[1]!)).id;
    const createAccount = (owner: string, name: string, archived = false) =>
      prisma.account.create({
        data: { userId: owner, name, type: 'CHECKING', archivedAt: archived ? new Date() : null },
      });
    checkingId = (await createAccount(userId, 'Conta corrente')).id;
    walletId = (await createAccount(userId, 'Carteira')).id;
    archivedId = (await createAccount(userId, 'Antiga', true)).id;
    otherAccountId = (await createAccount(otherUserId, 'Outra')).id;
    const createCategory = async (
      owner: string,
      name: string,
      type: 'INCOME' | 'EXPENSE',
      parentId?: string,
    ) =>
      (
        await prisma.category.create({
          data: { userId: owner, name, type, color: '#E0A44A', parentId },
        })
      ).id;
    foodId = await createCategory(userId, 'Alimentação', 'EXPENSE');
    marketId = await createCategory(userId, 'Mercado', 'EXPENSE', foodId);
    freelanceId = await createCategory(userId, 'Freelas', 'INCOME');
    otherCategoryId = await createCategory(otherUserId, 'Alimentação', 'EXPENSE');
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

  it('dá as 6 mais recentes do mês, da mais nova para a mais antiga', async () => {
    await entry('Freela · landing page', '2026-11-15', 105000, { categoryId: freelanceId });
    await entry('Farmácia', '2026-11-19', 4630);
    await entry('Delivery jantar', '2026-11-20', 5840);
    await entry('Ingresso festival · 1/2', '2026-11-21', 38000);
    await entry('Corrida por app', '2026-11-21', 2490);
    const marketEntry = await entry('Supermercado', DAY, 6860, { categoryId: marketId });
    await entry('Antiga do mês', '2026-11-02', 1000);

    const result = await getDashboardRecent(userId, { month: '2026-11' }, DAY);

    expect(result.month).toBe('2026-11');
    expect(result.today).toBe(DAY);
    expect(descriptions(result.items)).toEqual([
      'Supermercado',
      'Corrida por app',
      'Ingresso festival · 1/2',
      'Delivery jantar',
      'Farmácia',
      'Freela · landing page',
    ]);
    expect(result.items[0]).toMatchObject({
      id: marketEntry,
      type: 'EXPENSE',
      amount: -6860,
      date: DAY,
      category: { label: 'Alimentação › Mercado', color: '#E0A44A' },
      account: { id: checkingId, name: 'Conta corrente' },
      toAccount: null,
    });
    expect(result.items[5]).toMatchObject({ type: 'INCOME', amount: 105000 });
  });

  it('deixa fora a transação com data futura no mês e a de outro mês', async () => {
    await entry('Hoje', DAY, 1000);
    await entry('Amanhã', '2026-11-23', 1000);
    await entry('Mês passado', '2026-10-31', 1000);

    const result = await getDashboardRecent(userId, { month: '2026-11' }, DAY);

    expect(descriptions(result.items)).toEqual(['Hoje']);
  });

  it('mostra a transferência numa linha só, com a conta de destino', async () => {
    await transfer(checkingId, walletId, 20000, '2026-11-10');

    const result = await getDashboardRecent(userId, { month: '2026-11' }, DAY);

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      type: 'TRANSFER',
      amount: 20000,
      category: null,
      account: { id: checkingId },
      toAccount: { id: walletId, name: 'Carteira' },
    });
  });

  it('com filtro, só as contas escolhidas; a transferência entra pela outra ponta', async () => {
    await entry('Na corrente', '2026-11-10', 1000);
    await entry('Na carteira', '2026-11-11', 1000, { accountId: walletId });
    await transfer(checkingId, walletId, 20000, '2026-11-12');

    const result = await getDashboardRecent(
      userId,
      { month: '2026-11', accounts: [walletId] },
      DAY,
    );

    expect(descriptions(result.items)).toEqual(['Para a carteira', 'Na carteira']);
  });

  it('ignora no filtro a conta arquivada e a de outro usuário', async () => {
    await entry('Na corrente', '2026-11-10', 1000);
    await entry('Na arquivada', '2026-11-11', 1000, { accountId: archivedId });
    await entry('De outro', '2026-11-12', 1000, {
      accountId: otherAccountId,
      categoryId: otherCategoryId,
      owner: otherUserId,
    });

    const filtered = await getDashboardRecent(
      userId,
      { month: '2026-11', accounts: [checkingId, archivedId, otherAccountId] },
      DAY,
    );
    const all = await getDashboardRecent(userId, { month: '2026-11' }, DAY);

    expect(descriptions(filtered.items)).toEqual(['Na corrente']);
    // Sem filtro, a arquivada entra, como no extrato; a de outro usuário nunca
    expect(descriptions(all.items)).toEqual(['Na arquivada', 'Na corrente']);
  });

  it('num mês passado, vai até o último dia', async () => {
    await entry('Fim de outubro', '2026-10-31', 1000);
    await entry('Novembro', '2026-11-01', 1000);

    const result = await getDashboardRecent(userId, { month: '2026-10' }, DAY);

    expect(descriptions(result.items)).toEqual(['Fim de outubro']);
  });

  it('num mês futuro, não há nada até hoje', async () => {
    await entry('Dezembro', '2026-12-05', 1000);

    const result = await getDashboardRecent(userId, { month: '2026-12' }, DAY);

    expect(result.items).toEqual([]);
  });
});
