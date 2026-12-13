import { addMonths, CATEGORY_COLORS, CATEGORY_MESSAGES, monthStart, today } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { CategoryDetail } from '@modules/categories/categories.detail.js';
import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `category-detail-${crypto.randomUUID()}@test.local`;
const otherEmail = `category-detail-other-${crypto.randomUUID()}@test.local`;

describe('GET /categories/:id/detail', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let accountId: string;
  let otherAccountId: string;
  const month = monthStart(today());

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
    ).id;
    accountId = (
      await prisma.account.create({
        data: { userId, name: 'Conta', type: 'CHECKING', initialBalance: 0 },
      })
    ).id;
    otherAccountId = (
      await prisma.account.create({
        data: { userId: otherUserId, name: 'Conta', type: 'CHECKING', initialBalance: 0 },
      })
    ).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [email, otherEmail] } } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  async function getDetail(id: string, ownerId = userId) {
    const response = await fetch(`${server.baseUrl}/categories/${id}/detail`, {
      headers: { cookie: sessionCookie(ownerId) },
    });
    return { status: response.status, body: (await response.json()) as CategoryDetail };
  }

  function createCategory(
    name: string,
    options: { type?: 'EXPENSE' | 'INCOME'; parentId?: string; ownerId?: string } = {},
  ) {
    return prisma.category.create({
      data: {
        userId: options.ownerId ?? userId,
        name,
        type: options.type ?? 'EXPENSE',
        color: CATEGORY_COLORS.food,
        parentId: options.parentId,
      },
    });
  }

  function createTransaction(
    categoryId: string | null,
    amount: number,
    options: {
      date?: string;
      type?: 'EXPENSE' | 'INCOME' | 'TRANSFER';
      description?: string;
      ownerId?: string;
    } = {},
  ) {
    const ownerId = options.ownerId ?? userId;
    return prisma.transaction.create({
      data: {
        userId: ownerId,
        accountId: ownerId === userId ? accountId : otherAccountId,
        categoryId,
        type: options.type ?? 'EXPENSE',
        amount,
        date: new Date(options.date ?? month),
        description: options.description ?? 'Teste',
      },
    });
  }

  it('devolve 12 meses do mais antigo ao atual, somando as subcategorias', async () => {
    const food = await createCategory('Alimentação');
    const market = await createCategory('Mercado', { parentId: food.id });
    await createTransaction(food.id, -1000);
    await createTransaction(market.id, -2500);
    await createTransaction(market.id, -500, { date: addMonths(month, -2) });
    await createTransaction(food.id, -9999, { date: addMonths(month, -12) });

    const { status, body } = await getDetail(food.id);

    expect(status).toBe(200);
    expect(body.month).toBe(month);
    expect(body.months).toHaveLength(12);
    expect(body.months[0]?.month).toBe(addMonths(month, -11));
    expect(body.months[11]).toEqual({ month, total: 3500, count: 2 });
    expect(body.months[9]).toEqual({ month: addMonths(month, -2), total: 500, count: 1 });
    expect(body.months[10]).toEqual({ month: addMonths(month, -1), total: 0, count: 0 });
  });

  it('soma só o tipo da categoria no total do mês e deixa a transferência de fora', async () => {
    const food = await createCategory('Alimentação');
    const transport = await createCategory('Transporte');
    const salary = await createCategory('Salário', { type: 'INCOME' });
    await createTransaction(food.id, -3000);
    await createTransaction(transport.id, -7000);
    await createTransaction(salary.id, 500000, { type: 'INCOME' });
    await createTransaction(null, -4000, { type: 'TRANSFER' });
    await createTransaction(food.id, -6000, { date: addMonths(month, -1) });

    const { body } = await getDetail(food.id);

    expect(body.typeMonthTotal).toBe(10000);
    expect(body.months[11]?.total).toBe(3000);
    expect(body.places).toEqual([{ description: 'Teste', count: 1, total: 3000, lastDate: month }]);
  });

  it('calcula o total de receitas para uma categoria de receita', async () => {
    const salary = await createCategory('Salário', { type: 'INCOME' });
    const extra = await createCategory('Extra', { type: 'INCOME' });
    await createTransaction(salary.id, 400000, { type: 'INCOME' });
    await createTransaction(extra.id, 100000, { type: 'INCOME' });

    const { body } = await getDetail(salary.id);

    expect(body.typeMonthTotal).toBe(500000);
    expect(body.months[11]?.total).toBe(400000);
    expect(body.budget).toBeNull();
  });

  it('traz o orçamento do mês atual só quando existe', async () => {
    const food = await createCategory('Alimentação');
    const leisure = await createCategory('Lazer');
    await prisma.budget.createMany({
      data: [
        { userId, categoryId: food.id, month: new Date(month), amount: 90000 },
        { userId, categoryId: leisure.id, month: new Date(addMonths(month, -1)), amount: 5000 },
      ],
    });

    expect((await getDetail(food.id)).body.budget).toBe(90000);
    expect((await getDetail(leisure.id)).body.budget).toBeNull();
  });

  it('lista todas as subcategorias por valor e "Sem subcategoria" só com lançamento direto', async () => {
    const food = await createCategory('Alimentação');
    const market = await createCategory('Mercado', { parentId: food.id });
    const delivery = await createCategory('Delivery', { parentId: food.id });
    const bakery = await createCategory('Padaria', { parentId: food.id });
    await createTransaction(market.id, -6000);
    await createTransaction(market.id, -1000);
    await createTransaction(delivery.id, -2000);

    const withoutDirect = await getDetail(food.id);
    expect(withoutDirect.body.subcategories).toEqual([
      { id: market.id, name: 'Mercado', total: 7000, count: 2 },
      { id: delivery.id, name: 'Delivery', total: 2000, count: 1 },
      { id: bakery.id, name: 'Padaria', total: 0, count: 0 },
    ]);

    await createTransaction(food.id, -500);
    const withDirect = await getDetail(food.id);
    expect(withDirect.body.subcategories.at(-1)).toEqual({
      id: null,
      name: 'Sem subcategoria',
      total: 500,
      count: 1,
    });
  });

  it('devolve subcategorias vazias para categoria sem filhas', async () => {
    const food = await createCategory('Alimentação');
    await createTransaction(food.id, -500);

    expect((await getDetail(food.id)).body.subcategories).toEqual([]);
  });

  it('no detalhe de uma subcategoria, soma só ela, sem subcategorias nem orçamento', async () => {
    const food = await createCategory('Alimentação');
    const market = await createCategory('Mercado', { parentId: food.id });
    await createTransaction(food.id, -9000);
    await createTransaction(market.id, -2000, { description: 'Atacado' });
    await prisma.budget.create({
      data: { userId, categoryId: food.id, month: new Date(month), amount: 90000 },
    });

    const { body } = await getDetail(market.id);

    expect(body.months[11]).toEqual({ month, total: 2000, count: 1 });
    expect(body.subcategories).toEqual([]);
    expect(body.budget).toBeNull();
    expect(body.places.map(({ description }) => description)).toEqual(['Atacado']);
    expect(body.typeMonthTotal).toBe(11000);
  });

  it('agrupa "Onde mais gastou" pela descrição normalizada, só no mês atual', async () => {
    const food = await createCategory('Alimentação');
    await createTransaction(food.id, -1000, { description: 'Mercado' });
    await createTransaction(food.id, -2000, { description: 'mércado ' });
    await createTransaction(food.id, -500, { description: 'Feira' });
    await createTransaction(food.id, -9000, {
      description: 'Mercado',
      date: addMonths(month, -1),
    });

    const { body } = await getDetail(food.id);

    expect(body.places).toEqual([
      expect.objectContaining({ count: 2, total: 3000 }),
      expect.objectContaining({ description: 'Feira', count: 1, total: 500 }),
    ]);
  });

  it('responde 404 para categoria de outro usuário e id malformado', async () => {
    const other = await createCategory('Do outro', { ownerId: otherUserId });

    for (const id of [other.id, 'nao-e-uuid', crypto.randomUUID()]) {
      const { status, body } = await getDetail(id);
      expect(status).toBe(404);
      expect(body).toEqual({ message: CATEGORY_MESSAGES.notFound });
    }
  });

  it('nunca soma transações nem orçamentos de outro usuário', async () => {
    const food = await createCategory('Alimentação');
    const otherFood = await createCategory('Alimentação', { ownerId: otherUserId });
    await createTransaction(food.id, -1000);
    await createTransaction(otherFood.id, -5000, { ownerId: otherUserId });
    await prisma.budget.create({
      data: { userId: otherUserId, categoryId: otherFood.id, month: new Date(month), amount: 1 },
    });

    const { body } = await getDetail(food.id);

    expect(body.typeMonthTotal).toBe(1000);
    expect(body.months[11]?.total).toBe(1000);
    expect(body.budget).toBeNull();
  });
});
