import { CATEGORY_COLORS, monthPeriod, today, TRANSACTION_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `transactions-transfers-${crypto.randomUUID()}@test.local`;
const otherEmail = `transactions-transfers-other-${crypto.randomUUID()}@test.local`;

// Hoje: o saldo atual, o patrimônio de hoje e o total do mês das categorias enxergam a transferência
const DATE = today();
const NOT_FOUND = { message: TRANSACTION_MESSAGES.transactionNotFound };

type TransferDetailJson = {
  id: string;
  type: string;
  amount: number;
  date: string;
  description: string;
  note: string | null;
  account: { id: string; name: string; archived: boolean };
  toAccount: { id: string; name: string; archived: boolean };
};

describe('transferências em /transactions', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let walletId: string;
  let archivedId: string;
  let otherAccountId: string;
  let marketId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
    ).id;
    checkingId = (await createAccountFor(userId, 'Conta corrente', 500000)).id;
    savingsId = (await createAccountFor(userId, 'Reserva', 100000)).id;
    walletId = (await createAccountFor(userId, 'Carteira', 0)).id;
    archivedId = (await createAccountFor(userId, 'Antiga', 0, true)).id;
    otherAccountId = (await createAccountFor(otherUserId, 'Dela', 0)).id;
    marketId = (
      await prisma.category.create({
        data: { userId, name: 'Mercado', type: 'EXPENSE', color: CATEGORY_COLORS.food },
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

  async function json<T>(method: string, path: string, body?: unknown): Promise<T> {
    return (await (await request(method, path, body)).json()) as T;
  }

  function createAccountFor(
    ownerId: string,
    name: string,
    initialBalance: number,
    archived = false,
  ) {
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

  function transferBody(overrides: Record<string, unknown> = {}) {
    return {
      type: 'TRANSFER',
      amount: 150000,
      date: DATE,
      description: 'Reserva do mês',
      accountId: checkingId,
      toAccountId: savingsId,
      ...overrides,
    };
  }

  async function createTransfer(overrides: Record<string, unknown> = {}) {
    const response = await request('POST', '/transactions', transferBody(overrides));
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string };
  }

  function legsOf(transferId: string) {
    return prisma.transaction.findMany({ where: { transferId }, orderBy: { amount: 'asc' } });
  }

  async function transferIdOf(id: string): Promise<string> {
    return (await prisma.transaction.findUniqueOrThrow({ where: { id } })).transferId!;
  }

  async function balances(): Promise<Record<string, number>> {
    const accounts = await json<{ id: string; balance: number }[]>('GET', '/accounts');
    return Object.fromEntries(accounts.map(({ id, balance }) => [id, balance]));
  }

  async function netWorthToday(): Promise<number> {
    const { points } = await json<{ points: { amount: number }[] }>(
      'GET',
      '/accounts/net-worth-history',
    );
    return points.at(-1)!.amount;
  }

  describe('POST', () => {
    it('grava a saída na origem e a entrada no destino, ligadas e com os mesmos dados', async () => {
      const response = await request('POST', '/transactions', transferBody());

      expect(response.status).toBe(201);
      const created = (await response.json()) as Record<string, unknown>;
      expect(created).toEqual({
        id: expect.any(String) as string,
        type: 'TRANSFER',
        amount: 150000,
        date: DATE,
        description: 'Reserva do mês',
        accountId: checkingId,
        toAccountId: savingsId,
        tags: [],
      });

      const legs = await legsOf(await transferIdOf(created.id as string));
      expect(legs).toHaveLength(2);
      expect(legs.map(({ id, accountId, amount }) => ({ id, accountId, amount }))).toEqual([
        { id: created.id, accountId: checkingId, amount: -150000 },
        { id: expect.any(String) as string, accountId: savingsId, amount: 150000 },
      ]);
      for (const leg of legs) {
        expect(leg).toMatchObject({
          userId,
          type: 'TRANSFER',
          categoryId: null,
          description: 'Reserva do mês',
          note: null,
        });
      }
    });

    it('sem descrição, grava "Transferência para" o destino', async () => {
      const { id } = await createTransfer({ description: '  ' });

      const legs = await legsOf(await transferIdOf(id));
      expect(legs.map((leg) => leg.description)).toEqual([
        'Transferência para Reserva',
        'Transferência para Reserva',
      ]);
    });

    it('aparece numa linha só e fica fora de entradas, saídas, total do dia e categorias', async () => {
      await prisma.transaction.create({
        data: {
          userId,
          accountId: checkingId,
          categoryId: marketId,
          type: 'EXPENSE',
          amount: -8000,
          date: new Date(DATE),
          description: 'Feira',
        },
      });
      const categoriesBefore = await json<unknown>('GET', '/categories');

      const { id } = await createTransfer();

      const { start, end } = monthPeriod(DATE);
      const list = await json<{ items: { id: string; type: string; toAccount: unknown }[] }>(
        'GET',
        `/transactions?from=${start}&to=${end}`,
      );
      const transfers = list.items.filter((item) => item.type === 'TRANSFER');
      expect(transfers).toEqual([
        expect.objectContaining({ id, toAccount: { id: savingsId, name: 'Reserva' } }),
      ]);

      const summary = await json<Record<string, unknown>>(
        'GET',
        `/transactions/summary?from=${start}&to=${end}`,
      );
      expect(summary).toMatchObject({
        income: 0,
        expense: 8000,
        incomeCount: 0,
        expenseCount: 1,
        transferCount: 1,
        days: [{ date: DATE, total: -8000 }],
      });
      expect(await json<unknown>('GET', '/categories')).toEqual(categoriesBefore);
    });

    it('move o saldo das duas contas sem mudar o patrimônio', async () => {
      const netWorthBefore = await netWorthToday();

      await createTransfer();

      expect(await balances()).toMatchObject({
        [checkingId]: 500000 - 150000,
        [savingsId]: 100000 + 150000,
      });
      expect(await netWorthToday()).toBe(netWorthBefore);
    });

    it.each([
      [{ toAccountId: undefined }, 400, TRANSACTION_MESSAGES.toAccountRequired],
      [{ accountId: undefined }, 400, TRANSACTION_MESSAGES.fromAccountRequired],
      [{ toAccountId: 'origem' }, 400, TRANSACTION_MESSAGES.sameAccount],
      [{ toAccountId: 'arquivada' }, 400, TRANSACTION_MESSAGES.accountArchived],
      [{ accountId: 'arquivada' }, 400, TRANSACTION_MESSAGES.accountArchived],
      [{ toAccountId: 'de outro usuário' }, 404, TRANSACTION_MESSAGES.accountNotFound],
      [{ amount: 0 }, 400, TRANSACTION_MESSAGES.amountRequired],
    ])('recusa %o sem gravar nada', async (overrides, status, message) => {
      const ids: Record<string, string> = {
        origem: checkingId,
        arquivada: archivedId,
        'de outro usuário': otherAccountId,
      };
      const resolved = Object.fromEntries(
        Object.entries(overrides).map(([key, value]) => [
          key,
          typeof value === 'string' ? ids[value] : value,
        ]),
      );

      const response = await request('POST', '/transactions', transferBody(resolved));

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ message });
      expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
    });
  });

  describe('GET /:id', () => {
    it('abre a transferência pela saída e pela entrada, sempre com o id da saída', async () => {
      const { id } = await createTransfer();
      const incoming = (await legsOf(await transferIdOf(id)))[1]!;

      for (const legId of [id, incoming.id]) {
        const response = await request('GET', `/transactions/${legId}`);
        expect(response.status).toBe(200);
        expect((await response.json()) as TransferDetailJson).toEqual({
          id,
          type: 'TRANSFER',
          amount: 150000,
          date: DATE,
          description: 'Reserva do mês',
          note: null,
          account: { id: checkingId, name: 'Conta corrente', archived: false },
          toAccount: { id: savingsId, name: 'Reserva', archived: false },
          tags: [],
        });
      }
    });

    it('responde 404 para a transferência com pontas quebradas', async () => {
      const { id } = await createTransfer();
      const incoming = (await legsOf(await transferIdOf(id)))[1]!;
      await prisma.transaction.delete({ where: { id: incoming.id } });

      const response = await request('GET', `/transactions/${id}`);

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual(NOT_FOUND);
    });
  });

  describe('PUT /:id', () => {
    it('muda as duas pontas juntas e devolve o detalhe', async () => {
      const { id } = await createTransfer();
      const transferId = await transferIdOf(id);

      const response = await request(
        'PUT',
        `/transactions/${id}`,
        transferBody({
          amount: 20000,
          date: '2026-11-20',
          description: 'Para o fim de semana',
          note: 'Saque',
          accountId: savingsId,
          toAccountId: walletId,
        }),
      );

      expect(response.status).toBe(200);
      expect((await response.json()) as TransferDetailJson).toMatchObject({
        id,
        amount: 20000,
        date: '2026-11-20',
        description: 'Para o fim de semana',
        note: 'Saque',
        account: { id: savingsId },
        toAccount: { id: walletId },
      });
      const legs = await legsOf(transferId);
      expect(
        legs.map(({ id: legId, accountId, amount }) => ({ legId, accountId, amount })),
      ).toEqual([
        { legId: id, accountId: savingsId, amount: -20000 },
        { legId: expect.any(String) as string, accountId: walletId, amount: 20000 },
      ]);
      for (const leg of legs) {
        expect(leg).toMatchObject({ description: 'Para o fim de semana', note: 'Saque' });
      }
      expect(await balances()).toMatchObject({
        [checkingId]: 500000,
        [savingsId]: 100000 - 20000,
        [walletId]: 20000,
      });
    });

    it('edita pela ponta de entrada e refaz a descrição vazia pelo destino novo', async () => {
      const { id } = await createTransfer();
      const incoming = (await legsOf(await transferIdOf(id)))[1]!;

      const response = await request(
        'PUT',
        `/transactions/${incoming.id}`,
        transferBody({ description: '', toAccountId: walletId }),
      );

      expect(response.status).toBe(200);
      expect((await response.json()) as TransferDetailJson).toMatchObject({
        id,
        description: 'Transferência para Carteira',
      });
    });

    it('mantém a conta arquivada que já era da ponta, mas não troca para outra arquivada', async () => {
      const { id } = await createTransfer();
      await prisma.account.update({ where: { id: savingsId }, data: { archivedAt: new Date() } });

      const kept = await request('PUT', `/transactions/${id}`, transferBody({ amount: 1000 }));
      expect(kept.status).toBe(200);
      expect(((await kept.json()) as TransferDetailJson).toAccount).toEqual({
        id: savingsId,
        name: 'Reserva',
        archived: true,
      });

      const moved = await request(
        'PUT',
        `/transactions/${id}`,
        transferBody({ accountId: archivedId }),
      );
      expect(moved.status).toBe(400);
      expect(await moved.json()).toEqual({ message: TRANSACTION_MESSAGES.accountArchived });
    });

    it('não transforma despesa em transferência', async () => {
      const expense = await prisma.transaction.create({
        data: {
          userId,
          accountId: checkingId,
          categoryId: marketId,
          type: 'EXPENSE',
          amount: -8000,
          date: new Date(DATE),
          description: 'Feira',
        },
      });

      const response = await request('PUT', `/transactions/${expense.id}`, transferBody());

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: TRANSACTION_MESSAGES.typeChangeNotAllowed });
      expect(await prisma.transaction.findUnique({ where: { id: expense.id } })).toMatchObject({
        type: 'EXPENSE',
        amount: -8000,
      });
    });

    it('recusa a mesma conta sem mudar nada', async () => {
      const { id } = await createTransfer();

      const response = await request(
        'PUT',
        `/transactions/${id}`,
        transferBody({ toAccountId: checkingId }),
      );

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: TRANSACTION_MESSAGES.sameAccount });
      expect((await legsOf(await transferIdOf(id))).map((leg) => leg.accountId)).toEqual([
        checkingId,
        savingsId,
      ]);
    });
  });

  describe('DELETE /:id', () => {
    it('apaga as duas pontas pela entrada e devolve os saldos', async () => {
      const before = await balances();
      const { id } = await createTransfer();
      const transferId = await transferIdOf(id);
      const incoming = (await legsOf(transferId))[1]!;

      const response = await request('DELETE', `/transactions/${incoming.id}`);

      expect(response.status).toBe(204);
      expect(await legsOf(transferId)).toEqual([]);
      expect(await balances()).toEqual(before);
    });
  });

  describe('outro usuário', () => {
    it('não lê, não edita nem exclui a transferência de outro usuário', async () => {
      const { id } = await createTransfer();
      const transferId = await transferIdOf(id);
      for (const [method, body] of [
        ['GET', undefined],
        ['PUT', transferBody({ accountId: otherAccountId })],
        ['DELETE', undefined],
      ] as const) {
        // Mesmo servidor, sessão do outro usuário
        const response = await fetch(`${server.baseUrl}/transactions/${id}`, {
          method,
          headers: { 'content-type': 'application/json', cookie: sessionCookie(otherUserId) },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual(NOT_FOUND);
      }

      expect(await legsOf(transferId)).toHaveLength(2);
    });

    it('não transfere com conta de outro usuário', async () => {
      const response = await request(
        'POST',
        '/transactions',
        transferBody({ accountId: otherAccountId }),
      );

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ message: TRANSACTION_MESSAGES.accountNotFound });
      expect(await prisma.transaction.count({ where: { userId: otherUserId } })).toBe(0);
    });
  });
});
