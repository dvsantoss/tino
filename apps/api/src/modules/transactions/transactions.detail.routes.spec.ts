import { CATEGORY_COLORS, monthPeriod, TRANSACTION_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `transactions-detail-${crypto.randomUUID()}@test.local`;
const otherEmail = `transactions-detail-other-${crypto.randomUUID()}@test.local`;

const DATE = '2026-11-21';
const NOT_FOUND = { message: TRANSACTION_MESSAGES.transactionNotFound };

type DetailJson = {
  id: string;
  type: string;
  amount: number;
  date: string;
  description: string;
  note: string | null;
  account: { id: string; name: string; archived: boolean };
  category: { id: string; label: string; color: string };
  categoryHistory: { name: string; color: string; months: { month: string; total: number }[] };
};

describe('/transactions/:id', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let accountId: string;
  let savingsId: string;
  let archivedId: string;
  let otherAccountId: string;
  let leisureId: string;
  let showsId: string;
  let salaryId: string;
  let otherCategoryId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
    ).id;
    accountId = (await createAccountFor(userId, 'Cartão de crédito')).id;
    savingsId = (await createAccountFor(userId, 'Reserva')).id;
    archivedId = (await createAccountFor(userId, 'Antiga', true)).id;
    otherAccountId = (await createAccountFor(otherUserId, 'Dela')).id;
    leisureId = (await createCategoryFor(userId, 'Lazer')).id;
    showsId = (await createCategoryFor(userId, 'Shows e eventos', { parentId: leisureId })).id;
    salaryId = (await createCategoryFor(userId, 'Salário', { type: 'INCOME' })).id;
    otherCategoryId = (await createCategoryFor(otherUserId, 'Lazer')).id;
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

  function createAccountFor(ownerId: string, name: string, archived = false) {
    return prisma.account.create({
      data: { userId: ownerId, name, type: 'CHECKING', archivedAt: archived ? new Date() : null },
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

  function createExpense(overrides: Record<string, unknown> = {}) {
    return prisma.transaction.create({
      data: {
        userId,
        accountId,
        categoryId: showsId,
        type: 'EXPENSE',
        amount: -38000,
        date: new Date(DATE),
        description: 'Ingresso festival',
        note: 'Com a galera da faculdade',
        ...overrides,
      },
    });
  }

  function createTransfer() {
    const transferId = crypto.randomUUID();
    const leg = (account: string, amount: number) =>
      prisma.transaction.create({
        data: {
          userId,
          accountId: account,
          type: 'TRANSFER',
          amount,
          date: new Date(DATE),
          description: 'Reserva',
          transferId,
        },
      });
    return Promise.all([leg(accountId, -150000), leg(savingsId, 150000)]);
  }

  function body(overrides: Record<string, unknown> = {}) {
    return {
      type: 'EXPENSE',
      amount: 38000,
      date: DATE,
      description: 'Ingresso festival',
      note: 'Com a galera da faculdade',
      accountId,
      categoryId: showsId,
      ...overrides,
    };
  }

  describe('GET', () => {
    it('devolve a transação com conta, categoria e o histórico da categoria principal', async () => {
      const { id } = await createExpense();
      await createExpense({ categoryId: leisureId, amount: -5000, date: new Date('2026-10-05') });

      const response = await request('GET', `/transactions/${id}`);

      expect(response.status).toBe(200);
      const detail = (await response.json()) as DetailJson;
      expect(detail).toMatchObject({
        id,
        type: 'EXPENSE',
        amount: -38000,
        date: DATE,
        description: 'Ingresso festival',
        note: 'Com a galera da faculdade',
        account: { id: accountId, name: 'Cartão de crédito', archived: false },
        category: { id: showsId, label: 'Lazer › Shows e eventos', color: CATEGORY_COLORS.leisure },
      });
      expect(detail.categoryHistory.name).toBe('Lazer');
      expect(detail.categoryHistory.months).toHaveLength(6);
      expect(detail.categoryHistory.months.slice(-2)).toEqual([
        { month: '2026-10-01', total: 5000 },
        { month: '2026-11-01', total: 38000 },
      ]);
    });

    it('responde 404 para transação de outro usuário, inexistente ou malformada', async () => {
      const others = await prisma.transaction.create({
        data: {
          userId: otherUserId,
          accountId: otherAccountId,
          categoryId: otherCategoryId,
          type: 'EXPENSE',
          amount: -100,
          date: new Date(DATE),
          description: 'Dela',
        },
      });

      for (const id of [others.id, crypto.randomUUID(), 'abc']) {
        const response = await request('GET', `/transactions/${id}`);
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual(NOT_FOUND);
      }
    });
  });

  describe('PUT', () => {
    it('grava todos os campos e devolve o detalhe atualizado', async () => {
      const { id } = await createExpense();

      const response = await request(
        'PUT',
        `/transactions/${id}`,
        body({
          amount: 41050,
          date: '2026-11-20',
          description: 'Ingresso do festival',
          note: 'Pago no débito',
          accountId: savingsId,
          categoryId: leisureId,
        }),
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        id,
        amount: -41050,
        date: '2026-11-20',
        description: 'Ingresso do festival',
        note: 'Pago no débito',
        account: { id: savingsId },
        category: { id: leisureId, label: 'Lazer' },
      });
    });

    it('trocar o tipo inverte o sinal e exige categoria do novo tipo', async () => {
      const { id } = await createExpense();

      const wrong = await request('PUT', `/transactions/${id}`, body({ type: 'INCOME' }));
      expect(wrong.status).toBe(400);
      expect(await wrong.json()).toEqual({
        message: TRANSACTION_MESSAGES.categoryWrongType.INCOME,
      });

      const right = await request(
        'PUT',
        `/transactions/${id}`,
        body({ type: 'INCOME', categoryId: salaryId }),
      );
      expect(right.status).toBe(200);
      expect(await right.json()).toMatchObject({ type: 'INCOME', amount: 38000 });
    });

    it('grava o nome da categoria quando a descrição vem vazia e apaga a nota vazia', async () => {
      const { id } = await createExpense();

      const response = await request(
        'PUT',
        `/transactions/${id}`,
        body({ description: '', note: '  ' }),
      );

      expect(await response.json()).toMatchObject({
        description: 'Lazer › Shows e eventos',
        note: null,
      });
    });

    it('a nota gravada passa a ser achada pela busca do extrato', async () => {
      const { id } = await createExpense({ note: null });
      await request('PUT', `/transactions/${id}`, body({ note: 'Show do Recife' }));

      const { start, end } = monthPeriod(DATE);
      const list = (await (
        await request('GET', `/transactions?from=${start}&to=${end}&q=recife`)
      ).json()) as { items: { id: string; note: string | null }[] };

      expect(list.items).toEqual([expect.objectContaining({ id, note: 'Show do Recife' })]);
    });

    it('mantém a conta arquivada que já era a dela, mas não move para outra arquivada', async () => {
      const inArchived = await createExpense({ accountId: archivedId });
      const kept = await request(
        'PUT',
        `/transactions/${inArchived.id}`,
        body({ accountId: archivedId, note: 'Ajuste' }),
      );
      expect(kept.status).toBe(200);
      expect(await kept.json()).toMatchObject({ account: { id: archivedId, archived: true } });

      const { id } = await createExpense();
      const moved = await request('PUT', `/transactions/${id}`, body({ accountId: archivedId }));
      expect(moved.status).toBe(400);
      expect(await moved.json()).toEqual({ message: TRANSACTION_MESSAGES.accountArchived });
      expect((await prisma.transaction.findUnique({ where: { id } }))?.accountId).toBe(accountId);
    });

    it('recusa campo inválido sem gravar nada', async () => {
      const { id } = await createExpense();

      for (const [override, message] of [
        [{ amount: 0 }, TRANSACTION_MESSAGES.amountRequired],
        [{ date: '2026-02-30' }, TRANSACTION_MESSAGES.dateInvalid],
        [{ note: 'a'.repeat(501) }, TRANSACTION_MESSAGES.noteTooLong],
      ] as const) {
        const response = await request('PUT', `/transactions/${id}`, body(override));
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ message });
      }
      expect((await prisma.transaction.findUnique({ where: { id } }))?.amount).toBe(-38000);
    });

    it('conta ou categoria de outro usuário respondem 404', async () => {
      const { id } = await createExpense();

      const account = await request(
        'PUT',
        `/transactions/${id}`,
        body({ accountId: otherAccountId }),
      );
      expect(account.status).toBe(404);
      expect(await account.json()).toEqual({ message: TRANSACTION_MESSAGES.accountNotFound });

      const category = await request(
        'PUT',
        `/transactions/${id}`,
        body({ categoryId: otherCategoryId }),
      );
      expect(category.status).toBe(404);
      expect(await category.json()).toEqual({ message: TRANSACTION_MESSAGES.categoryNotFound });
    });

    it('não altera transação de outro usuário nem transforma transferência em despesa', async () => {
      const others = await prisma.transaction.create({
        data: {
          userId: otherUserId,
          accountId: otherAccountId,
          categoryId: otherCategoryId,
          type: 'EXPENSE',
          amount: -100,
          date: new Date(DATE),
          description: 'Dela',
        },
      });
      const [transferLeg] = await createTransfer();

      const response = await request('PUT', `/transactions/${others.id}`, body());
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual(NOT_FOUND);

      const transfer = await request('PUT', `/transactions/${transferLeg.id}`, body());
      expect(transfer.status).toBe(400);
      expect(await transfer.json()).toEqual({
        message: TRANSACTION_MESSAGES.typeChangeNotAllowed,
      });
      expect((await prisma.transaction.findUnique({ where: { id: others.id } }))?.amount).toBe(
        -100,
      );
      expect((await prisma.transaction.findUnique({ where: { id: transferLeg.id } }))?.type).toBe(
        'TRANSFER',
      );
    });
  });

  describe('DELETE', () => {
    it('exclui a transação, que some do extrato e do resumo', async () => {
      const { id } = await createExpense();

      const response = await request('DELETE', `/transactions/${id}`);

      expect(response.status).toBe(204);
      expect(await prisma.transaction.findUnique({ where: { id } })).toBeNull();
      const { start, end } = monthPeriod(DATE);
      const summary = (await (
        await request('GET', `/transactions/summary?from=${start}&to=${end}`)
      ).json()) as { expense: number; expenseCount: number };
      expect(summary).toMatchObject({ expense: 0, expenseCount: 0 });
    });

    it('não exclui transação de outro usuário nem inexistente', async () => {
      const others = await prisma.transaction.create({
        data: {
          userId: otherUserId,
          accountId: otherAccountId,
          categoryId: otherCategoryId,
          type: 'EXPENSE',
          amount: -100,
          date: new Date(DATE),
          description: 'Dela',
        },
      });

      for (const id of [others.id, crypto.randomUUID()]) {
        const response = await request('DELETE', `/transactions/${id}`);
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual(NOT_FOUND);
      }
      expect(await prisma.transaction.count({ where: { id: others.id } })).toBe(1);
    });
  });
});
