import { addDays, CATEGORY_COLORS, TRANSACTION_MESSAGES, today } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `transactions-${crypto.randomUUID()}@test.local`;
const otherEmail = `transactions-other-${crypto.randomUUID()}@test.local`;

type TransactionJson = {
  id: string;
  type: string;
  amount: number;
  date: string;
  description: string;
  accountId: string;
  categoryId: string;
};

describe('POST /transactions', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let accountId: string;
  let expenseCategoryId: string;
  let incomeCategoryId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
    ).id;
    accountId = (await createAccountFor(userId, 'Conta corrente', 10000)).id;
    expenseCategoryId = (await createCategoryFor(userId, 'Lazer')).id;
    incomeCategoryId = (await createCategoryFor(userId, 'Salário', { type: 'INCOME' })).id;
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

  function createAccountFor(ownerId: string, name: string, initialBalance = 0, archived = false) {
    return prisma.account.create({
      data: {
        userId: ownerId,
        name,
        type: 'CHECKING',
        initialBalance,
        archivedAt: archived ? new Date() : null,
      },
    });
  }

  function createCategoryFor(
    ownerId: string,
    name: string,
    options: { type?: 'EXPENSE' | 'INCOME'; parentId?: string } = {},
  ) {
    return prisma.category.create({
      data: {
        userId: ownerId,
        name,
        type: options.type ?? 'EXPENSE',
        color: CATEGORY_COLORS.leisure,
        parentId: options.parentId,
      },
    });
  }

  function expenseBody(overrides: Record<string, unknown> = {}) {
    return {
      type: 'EXPENSE',
      amount: 76000,
      date: today(),
      description: 'Ingresso festival',
      accountId,
      categoryId: expenseCategoryId,
      ...overrides,
    };
  }

  async function expectRejected(body: unknown, status: number, message: string) {
    const response = await request('POST', '/transactions', body);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ message });
    expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
  }

  async function balanceOf(id: string) {
    const accounts = (await (await request('GET', '/accounts')).json()) as {
      id: string;
      balance: number;
    }[];
    return accounts.find((account) => account.id === id)?.balance;
  }

  it('grava a despesa com valor negativo e devolve a transação', async () => {
    const response = await request('POST', '/transactions', expenseBody({ date: '2026-11-21' }));

    expect(response.status).toBe(201);
    const transaction = (await response.json()) as TransactionJson;
    expect(transaction).toEqual({
      id: expect.any(String) as string,
      type: 'EXPENSE',
      amount: -76000,
      date: '2026-11-21',
      description: 'Ingresso festival',
      accountId,
      categoryId: expenseCategoryId,
      tags: [],
    });

    const saved = await prisma.transaction.findUniqueOrThrow({ where: { id: transaction.id } });
    expect(saved).toMatchObject({ userId, amount: -76000, type: 'EXPENSE', transferId: null });
    expect(saved.date.toISOString()).toBe('2026-11-21T00:00:00.000Z');
  });

  it('grava a receita com valor positivo', async () => {
    const response = await request(
      'POST',
      '/transactions',
      expenseBody({ type: 'INCOME', amount: 500000, categoryId: incomeCategoryId }),
    );

    expect(response.status).toBe(201);
    expect(((await response.json()) as TransactionJson).amount).toBe(500000);
  });

  it('atualiza o saldo da conta e o total do mês da categoria', async () => {
    await request('POST', '/transactions', expenseBody({ amount: 2500 }));

    expect(await balanceOf(accountId)).toBe(10000 - 2500);
    const categories = (await (await request('GET', '/categories')).json()) as {
      id: string;
      monthTotal: number;
      monthCount: number;
    }[];
    expect(categories.find((category) => category.id === expenseCategoryId)).toMatchObject({
      monthTotal: 2500,
      monthCount: 1,
    });
  });

  it('aceita subcategoria e soma no total dela e no da categoria-pai', async () => {
    const shows = await createCategoryFor(userId, 'Shows', { parentId: expenseCategoryId });

    const response = await request(
      'POST',
      '/transactions',
      expenseBody({ amount: 4000, categoryId: shows.id, description: '' }),
    );

    expect(response.status).toBe(201);
    const transaction = (await response.json()) as TransactionJson;
    expect(transaction.categoryId).toBe(shows.id);
    expect(transaction.description).toBe('Lazer › Shows');

    const categories = (await (await request('GET', '/categories')).json()) as {
      id: string;
      monthTotal: number;
    }[];
    const totalOf = (id: string) => categories.find((category) => category.id === id)?.monthTotal;
    expect(totalOf(shows.id)).toBe(4000);
    expect(totalOf(expenseCategoryId)).toBe(4000);
  });

  it('grava o nome da categoria quando a descrição vem vazia', async () => {
    const withoutDescription = { ...expenseBody(), description: undefined };

    const response = await request('POST', '/transactions', withoutDescription);

    expect(((await response.json()) as TransactionJson).description).toBe('Lazer');
  });

  it('não muda o saldo de hoje com data futura', async () => {
    const tomorrow = addDays(today(), 1);

    const response = await request('POST', '/transactions', expenseBody({ date: tomorrow }));

    expect(response.status).toBe(201);
    expect(await balanceOf(accountId)).toBe(10000);
  });

  it.each([
    [{ amount: 0 }, TRANSACTION_MESSAGES.amountRequired],
    [{ amount: -100 }, TRANSACTION_MESSAGES.amountRequired],
    [{ amount: 10.5 }, TRANSACTION_MESSAGES.amountInvalid],
    [{ amount: 1_000_000_001 }, TRANSACTION_MESSAGES.amountTooLarge],
    [{ date: '2026-02-30' }, TRANSACTION_MESSAGES.dateInvalid],
    [{ date: '21/11/2026' }, TRANSACTION_MESSAGES.dateInvalid],
    [{ type: 'LOAN' }, TRANSACTION_MESSAGES.typeRequired],
    [{ description: 'a'.repeat(81) }, TRANSACTION_MESSAGES.descriptionTooLong],
    [{ accountId: 'abc' }, TRANSACTION_MESSAGES.accountRequired],
    [{ categoryId: undefined }, TRANSACTION_MESSAGES.categoryRequired],
  ])('recusa %o com 400', async (overrides, message) => {
    await expectRejected(expenseBody(overrides), 400, message);
  });

  it('recusa categoria de outro tipo', async () => {
    await expectRejected(
      expenseBody({ categoryId: incomeCategoryId }),
      400,
      TRANSACTION_MESSAGES.categoryWrongType.EXPENSE,
    );
    await expectRejected(
      expenseBody({ type: 'INCOME' }),
      400,
      TRANSACTION_MESSAGES.categoryWrongType.INCOME,
    );
  });

  it('recusa conta arquivada', async () => {
    const archived = await createAccountFor(userId, 'Antiga', 0, true);

    await expectRejected(
      expenseBody({ accountId: archived.id }),
      400,
      TRANSACTION_MESSAGES.accountArchived,
    );
  });

  it('responde 404 para conta ou categoria de outro usuário ou inexistente', async () => {
    const otherAccount = await createAccountFor(otherUserId, 'Do outro');
    const otherCategory = await createCategoryFor(otherUserId, 'Do outro');

    await expectRejected(
      expenseBody({ accountId: otherAccount.id }),
      404,
      TRANSACTION_MESSAGES.accountNotFound,
    );
    await expectRejected(
      expenseBody({ categoryId: otherCategory.id }),
      404,
      TRANSACTION_MESSAGES.categoryNotFound,
    );
    await expectRejected(
      expenseBody({ accountId: crypto.randomUUID() }),
      404,
      TRANSACTION_MESSAGES.accountNotFound,
    );
    expect(await prisma.transaction.count({ where: { userId: otherUserId } })).toBe(0);
  });

  it('ignora userId enviado no corpo', async () => {
    const response = await request('POST', '/transactions', expenseBody({ userId: otherUserId }));

    const { id } = (await response.json()) as TransactionJson;
    const saved = await prisma.transaction.findUniqueOrThrow({ where: { id } });
    expect(saved.userId).toBe(userId);
  });
});
