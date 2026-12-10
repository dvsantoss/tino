import { addMonths, CATEGORY_COLORS, CATEGORY_MESSAGES, today } from '@repo/shared';
import { createDefaultCategories } from '@repo/database';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `categories-${crypto.randomUUID()}@test.local`;
const otherEmail = `categories-other-${crypto.randomUUID()}@test.local`;

type CategoryJson = {
  id: string;
  parentId: string | null;
  name: string;
  type: string;
  color: string;
  transactionCount: number;
  monthCount: number;
  monthTotal: number;
};

describe('/categories', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let accountId: string;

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
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [email, otherEmail] } } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  function request(method: string, path: string, body?: unknown) {
    return fetch(`${server.baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie: sessionCookie(userId) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  function createCategoryFor(
    ownerId: string,
    name: string,
    options: { type?: 'EXPENSE' | 'INCOME'; parentId?: string; color?: string } = {},
  ) {
    return prisma.category.create({
      data: {
        userId: ownerId,
        name,
        type: options.type ?? 'EXPENSE',
        color: options.color ?? CATEGORY_COLORS.food,
        parentId: options.parentId,
      },
    });
  }

  function createTransaction(
    categoryId: string | null,
    amount: number,
    date = today(),
    type: 'EXPENSE' | 'INCOME' = 'EXPENSE',
  ) {
    return prisma.transaction.create({
      data: {
        userId,
        accountId,
        categoryId,
        type,
        amount,
        date: new Date(date),
        description: 'Teste',
      },
    });
  }

  describe('GET', () => {
    it('devolve só as categorias do usuário', async () => {
      await createCategoryFor(userId, 'Alimentação');
      await createCategoryFor(otherUserId, 'Do outro');

      const response = await request('GET', '/categories');

      expect(response.status).toBe(200);
      const categories = (await response.json()) as CategoryJson[];
      expect(categories.map((category) => category.name)).toEqual(['Alimentação']);
      expect(categories[0]).toEqual({
        id: expect.any(String) as string,
        parentId: null,
        name: 'Alimentação',
        type: 'EXPENSE',
        color: CATEGORY_COLORS.food,
        transactionCount: 0,
        monthCount: 0,
        monthTotal: 0,
      });
    });

    it('soma as subcategorias no pai e separa o mês do histórico', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });
      const salary = await createCategoryFor(userId, 'Salário', { type: 'INCOME' });
      await createTransaction(food.id, -1000);
      await createTransaction(market.id, -2500);
      await createTransaction(market.id, -9000, addMonths(today(), -2));
      await createTransaction(salary.id, 500000, today(), 'INCOME');
      await createTransaction(null, -777);

      const response = await request('GET', '/categories');
      const byName = new Map(
        ((await response.json()) as CategoryJson[]).map((category) => [category.name, category]),
      );

      expect(byName.get('Alimentação')).toMatchObject({
        transactionCount: 3,
        monthCount: 2,
        monthTotal: 3500,
      });
      expect(byName.get('Mercado')).toMatchObject({
        transactionCount: 2,
        monthCount: 1,
        monthTotal: 2500,
      });
      expect(byName.get('Salário')).toMatchObject({ monthCount: 1, monthTotal: 500000 });
    });

    it('não conta as transações de outro usuário', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const otherAccount = await prisma.account.create({
        data: { userId: otherUserId, name: 'Outra', type: 'CHECKING', initialBalance: 0 },
      });
      await prisma.transaction.create({
        data: {
          userId: otherUserId,
          accountId: otherAccount.id,
          categoryId: food.id,
          type: 'EXPENSE',
          amount: -9999,
          date: new Date(today()),
          description: 'Alheia',
        },
      });

      const [category] = (await (await request('GET', '/categories')).json()) as CategoryJson[];

      expect(category).toMatchObject({ transactionCount: 0, monthTotal: 0 });
    });
  });
  describe('POST', () => {
    it('cria a categoria e devolve os dados dela', async () => {
      const response = await request('POST', '/categories', {
        name: '  Pets ',
        type: 'EXPENSE',
        color: CATEGORY_COLORS.leisure,
      });

      expect(response.status).toBe(201);
      const category = (await response.json()) as CategoryJson;
      expect(category).toEqual({
        id: expect.any(String) as string,
        parentId: null,
        name: 'Pets',
        type: 'EXPENSE',
        color: CATEGORY_COLORS.leisure,
        transactionCount: 0,
        monthCount: 0,
        monthTotal: 0,
      });
      expect(await prisma.category.findUnique({ where: { id: category.id } })).toMatchObject({
        userId,
        name: 'Pets',
      });
    });

    it('cria a subcategoria com o tipo e a cor do pai, ignorando os enviados', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');

      const response = await request('POST', '/categories', {
        name: 'Delivery',
        parentId: food.id,
        type: 'INCOME',
        color: CATEGORY_COLORS.health,
      });

      expect(response.status).toBe(201);
      expect(await response.json()).toMatchObject({
        parentId: food.id,
        type: 'EXPENSE',
        color: CATEGORY_COLORS.food,
      });
    });

    it('recusa subcategoria dentro de subcategoria', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });

      const response = await request('POST', '/categories', { name: 'Feira', parentId: market.id });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: CATEGORY_MESSAGES.nestedSubcategory });
    });

    it('trata categoria de outro usuário como pai inexistente', async () => {
      const foreign = await createCategoryFor(otherUserId, 'Do outro');

      const response = await request('POST', '/categories', {
        name: 'Intrusa',
        parentId: foreign.id,
      });

      expect(response.status).toBe(404);
      expect(await prisma.category.count({ where: { name: 'Intrusa' } })).toBe(0);
    });

    it.each([
      ['sem nome', { type: 'EXPENSE', color: CATEGORY_COLORS.food }],
      ['sem tipo', { name: 'X', color: CATEGORY_COLORS.food }],
      ['com cor fora da paleta', { name: 'X', type: 'EXPENSE', color: '#123456' }],
    ])('recusa categoria %s', async (_label, body) => {
      const response = await request('POST', '/categories', body);

      expect(response.status).toBe(400);
    });

    it('recusa nome repetido no mesmo tipo e nível, ignorando maiúsculas e espaços', async () => {
      await createCategoryFor(userId, 'Alimentação');

      const response = await request('POST', '/categories', {
        name: '  ALIMENTAÇÃO ',
        type: 'EXPENSE',
        color: CATEGORY_COLORS.food,
      });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ message: CATEGORY_MESSAGES.nameTaken });
    });

    it('aceita o mesmo nome em outro tipo, em outro pai e para outro usuário', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const leisure = await createCategoryFor(userId, 'Lazer');
      await createCategoryFor(userId, 'Outros', { parentId: food.id });
      await createCategoryFor(otherUserId, 'Extras');

      const sameNameIncome = await request('POST', '/categories', {
        name: 'Alimentação',
        type: 'INCOME',
        color: CATEGORY_COLORS.income,
      });
      const otherParent = await request('POST', '/categories', {
        name: 'Outros',
        parentId: leisure.id,
      });
      const otherUser = await request('POST', '/categories', {
        name: 'Extras',
        type: 'EXPENSE',
        color: CATEGORY_COLORS.other,
      });

      expect([sameNameIncome.status, otherParent.status, otherUser.status]).toEqual([
        201, 201, 201,
      ]);
    });

    it('ignora um userId enviado no corpo', async () => {
      const response = await request('POST', '/categories', {
        name: 'Minha',
        type: 'EXPENSE',
        color: CATEGORY_COLORS.food,
        userId: otherUserId,
      });

      const category = (await response.json()) as CategoryJson;
      expect(await prisma.category.findUnique({ where: { id: category.id } })).toMatchObject({
        userId,
      });
    });
  });

  describe('PATCH', () => {
    it('renomeia a categoria e devolve os totais', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      await createTransaction(food.id, -1500);

      const response = await request('PATCH', `/categories/${food.id}`, { name: ' Comida ' });

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        id: food.id,
        name: 'Comida',
        monthCount: 1,
        monthTotal: 1500,
      });
    });

    it('troca a cor do pai e leva as subcategorias junto', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });

      const response = await request('PATCH', `/categories/${food.id}`, {
        color: CATEGORY_COLORS.health,
      });

      expect(response.status).toBe(200);
      expect((await prisma.category.findUnique({ where: { id: market.id } }))?.color).toBe(
        CATEGORY_COLORS.health,
      );
    });

    it('recusa cor numa subcategoria, mas deixa renomear', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });

      const color = await request('PATCH', `/categories/${market.id}`, {
        color: CATEGORY_COLORS.health,
      });
      const name = await request('PATCH', `/categories/${market.id}`, { name: 'Feira' });

      expect(color.status).toBe(400);
      expect(name.status).toBe(200);
    });

    it('não troca o tipo', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');

      const response = await request('PATCH', `/categories/${food.id}`, { type: 'INCOME' });

      expect(response.status).toBe(400);
    });

    it('recusa nome já usado por outra categoria, mas aceita o próprio nome', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      await createCategoryFor(userId, 'Lazer');

      const taken = await request('PATCH', `/categories/${food.id}`, { name: 'lazer' });
      const same = await request('PATCH', `/categories/${food.id}`, { name: 'Alimentação' });

      expect(taken.status).toBe(409);
      expect(same.status).toBe(200);
    });

    it('responde 404 para categoria de outro usuário e para id malformado', async () => {
      const foreign = await createCategoryFor(otherUserId, 'Do outro');

      const other = await request('PATCH', `/categories/${foreign.id}`, { name: 'Minha agora' });
      const malformed = await request('PATCH', '/categories/abc', { name: 'X' });

      expect(other.status).toBe(404);
      expect(malformed.status).toBe(404);
      expect((await prisma.category.findUnique({ where: { id: foreign.id } }))?.name).toBe(
        'Do outro',
      );
    });

    it('trata as categorias padrão como as demais', async () => {
      await createDefaultCategories(prisma, userId);
      const housing = await prisma.category.findFirstOrThrow({
        where: { userId, name: 'Moradia' },
      });

      const response = await request('PATCH', `/categories/${housing.id}`, {
        name: 'Casa',
        color: CATEGORY_COLORS.other,
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ name: 'Casa', color: CATEGORY_COLORS.other });
    });
  });
  describe('DELETE', () => {
    it('exclui a categoria sem transações junto com as subcategorias', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });

      const response = await request('DELETE', `/categories/${food.id}`);

      expect(response.status).toBe(204);
      expect(await prisma.category.count({ where: { id: { in: [food.id, market.id] } } })).toBe(0);
    });

    it('pede o destino quando há transações e não apaga nada sem ele', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      await createTransaction(food.id, -1000);

      const response = await request('DELETE', `/categories/${food.id}`);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: CATEGORY_MESSAGES.moveToRequired });
      expect(await prisma.category.count({ where: { id: food.id } })).toBe(1);
    });

    it('move as transações da categoria e das subcategorias para o destino', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });
      const other = await createCategoryFor(userId, 'Outros');
      const own = await createTransaction(food.id, -1000);
      const child = await createTransaction(market.id, -2000);

      const response = await request('DELETE', `/categories/${food.id}?moveTo=${other.id}`);

      expect(response.status).toBe(204);
      const moved = await prisma.transaction.findMany({
        where: { id: { in: [own.id, child.id] } },
      });
      expect(moved.map((transaction) => transaction.categoryId)).toEqual([other.id, other.id]);
      expect(await prisma.category.count({ where: { id: { in: [food.id, market.id] } } })).toBe(0);
    });

    it('exclui só a subcategoria quando é ela o alvo', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });
      const transaction = await createTransaction(market.id, -500);

      const response = await request('DELETE', `/categories/${market.id}?moveTo=${food.id}`);

      expect(response.status).toBe(204);
      expect(
        (await prisma.transaction.findUnique({ where: { id: transaction.id } }))?.categoryId,
      ).toBe(food.id);
      expect(await prisma.category.count({ where: { id: food.id } })).toBe(1);
    });

    it('apaga os orçamentos da categoria e das subcategorias', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });
      const startMonth = new Date('2026-11-01');
      await prisma.budget.createMany({
        data: [food.id, market.id].map((categoryId) => ({
          userId,
          categoryId,
          startMonth,
          amount: 90000,
        })),
      });

      const response = await request('DELETE', `/categories/${food.id}`);

      expect(response.status).toBe(204);
      expect(await prisma.budget.count({ where: { userId } })).toBe(0);
    });

    it('recusa destino de outro tipo, a própria categoria, uma subcategoria dela ou de outro usuário', async () => {
      const food = await createCategoryFor(userId, 'Alimentação');
      const market = await createCategoryFor(userId, 'Mercado', { parentId: food.id });
      const salary = await createCategoryFor(userId, 'Salário', { type: 'INCOME' });
      const foreign = await createCategoryFor(otherUserId, 'Do outro');
      await createTransaction(food.id, -1000);

      for (const moveTo of [salary.id, food.id, market.id, foreign.id]) {
        const response = await request('DELETE', `/categories/${food.id}?moveTo=${moveTo}`);

        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ message: CATEGORY_MESSAGES.moveToInvalid });
      }
      expect(await prisma.category.count({ where: { id: food.id } })).toBe(1);
    });

    it('trata as categorias padrão como as demais', async () => {
      await createDefaultCategories(prisma, userId);
      const others = await prisma.category.findFirstOrThrow({ where: { userId, name: 'Outros' } });

      const response = await request('DELETE', `/categories/${others.id}`);

      expect(response.status).toBe(204);
    });

    it('responde 404 para categoria de outro usuário e para id malformado', async () => {
      const foreign = await createCategoryFor(otherUserId, 'Do outro');

      const other = await request('DELETE', `/categories/${foreign.id}`);
      const malformed = await request('DELETE', '/categories/abc');

      expect(other.status).toBe(404);
      expect(malformed.status).toBe(404);
      expect(await prisma.category.count({ where: { id: foreign.id } })).toBe(1);
    });
  });
});
