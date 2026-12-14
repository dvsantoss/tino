import { CATEGORY_COLORS, toDbDate, TRANSACTION_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { PAGINATION_MESSAGES } from '@shared/pagination/pagination.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `statement-${crypto.randomUUID()}@test.local`;
const otherEmail = `statement-other-${crypto.randomUUID()}@test.local`;

const NOVEMBER = 'from=2026-11-01&to=2026-11-30';

type ListItemJson = {
  id: string;
  type: string;
  amount: number;
  date: string;
  description: string;
  note: string | null;
  category: { label: string; color: string } | null;
  account: { id: string; name: string };
  toAccount: { id: string; name: string } | null;
};

type PageJson = { items: ListItemJson[]; nextOffset: number | null };

type SummaryJson = {
  income: number;
  expense: number;
  incomeCount: number;
  expenseCount: number;
  transferCount: number;
  days: { date: string; total: number | null }[];
};

describe('GET /transactions e /transactions/summary', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let reserveId: string;
  let leisureId: string;
  let salaryId: string;
  // Instante crescente: cada transação criada depois da anterior
  let clock: number;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    clock = Date.UTC(2026, 10, 1);
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
    ).id;
    checkingId = (await createAccount(userId, 'Conta corrente')).id;
    reserveId = (await createAccount(userId, 'Reserva')).id;
    leisureId = (await createCategory(userId, 'Lazer', 'EXPENSE')).id;
    salaryId = (await createCategory(userId, 'Salário', 'INCOME')).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [email, otherEmail] } } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  async function get<T>(path: string): Promise<{ status: number; body: T }> {
    const response = await fetch(`${server.baseUrl}${path}`, {
      headers: { cookie: sessionCookie(userId) },
    });
    return { status: response.status, body: (await response.json()) as T };
  }

  function createAccount(ownerId: string, name: string, archived = false) {
    return prisma.account.create({
      data: {
        userId: ownerId,
        name,
        type: 'CHECKING',
        initialBalance: 0,
        archivedAt: archived ? new Date() : null,
      },
    });
  }

  function createCategory(
    ownerId: string,
    name: string,
    type: 'EXPENSE' | 'INCOME',
    parentId?: string,
  ) {
    return prisma.category.create({
      data: { userId: ownerId, name, type, color: CATEGORY_COLORS.leisure, parentId },
    });
  }

  function nextInstant() {
    clock += 1000;
    return new Date(clock);
  }

  function entry(
    date: string,
    amount: number,
    options: { description?: string; note?: string; categoryId?: string; accountId?: string } = {},
  ) {
    return prisma.transaction.create({
      data: {
        userId,
        accountId: options.accountId ?? checkingId,
        categoryId: options.categoryId ?? (amount < 0 ? leisureId : salaryId),
        type: amount < 0 ? 'EXPENSE' : 'INCOME',
        amount,
        date: toDbDate(date),
        description: options.description ?? `Lançamento ${amount}`,
        note: options.note,
        createdAt: nextInstant(),
      },
    });
  }

  // As duas pontas, como o seed grava: mesmo transferId, mesmo instante
  async function transfer(date: string, amount: number, from = checkingId, to = reserveId) {
    const createdAt = nextInstant();
    const base = {
      userId,
      type: 'TRANSFER' as const,
      date: toDbDate(date),
      description: 'Para a reserva',
      transferId: crypto.randomUUID(),
      createdAt,
    };
    await prisma.transaction.createMany({
      data: [
        { ...base, accountId: from, amount: -amount },
        { ...base, accountId: to, amount },
      ],
    });
  }

  describe('GET /transactions', () => {
    it('lista o período do dia mais recente ao mais antigo e, no dia, a criada por último primeiro', async () => {
      await entry('2026-10-31', -100, { description: 'Outubro' });
      await entry('2026-11-20', -200, { description: 'Dia 20, primeira' });
      await entry('2026-11-28', -300, { description: 'Dia 28, futura' });
      await entry('2026-11-20', 400, { description: 'Dia 20, segunda' });
      await entry('2026-12-01', -500, { description: 'Dezembro' });

      const { status, body } = await get<PageJson>(`/transactions?${NOVEMBER}`);

      expect(status).toBe(200);
      expect(body.items.map((item) => item.description)).toEqual([
        'Dia 28, futura',
        'Dia 20, segunda',
        'Dia 20, primeira',
      ]);
      expect(body.nextOffset).toBeNull();
    });

    it('devolve a linha pronta para exibir, com nota e categoria', async () => {
      await entry('2026-11-21', -38000, { description: 'Ingresso', note: 'Parcela 1 de 2' });

      const { body } = await get<PageJson>(`/transactions?${NOVEMBER}`);

      expect(body.items).toEqual([
        {
          id: expect.any(String) as string,
          type: 'EXPENSE',
          amount: -38000,
          date: '2026-11-21',
          description: 'Ingresso',
          note: 'Parcela 1 de 2',
          category: { label: 'Lazer', color: CATEGORY_COLORS.leisure },
          account: { id: checkingId, name: 'Conta corrente' },
          toAccount: null,
          tags: [],
        },
      ]);
    });

    it('mostra a subcategoria como "Pai › Sub"', async () => {
      const shows = await createCategory(userId, 'Shows', 'EXPENSE', leisureId);
      await entry('2026-11-21', -38000, { categoryId: shows.id });

      const { body } = await get<PageJson>(`/transactions?${NOVEMBER}`);

      expect(body.items[0]?.category?.label).toBe('Lazer › Shows');
    });

    it('mostra a transferência uma vez, com o valor positivo e as duas contas', async () => {
      await transfer('2026-11-16', 150000);

      const { body } = await get<PageJson>(`/transactions?${NOVEMBER}`);

      expect(body.items).toHaveLength(1);
      expect(body.items[0]).toMatchObject({
        type: 'TRANSFER',
        amount: 150000,
        category: null,
        account: { id: checkingId, name: 'Conta corrente' },
        toAccount: { id: reserveId, name: 'Reserva' },
      });
    });

    it('continua listando transações de conta arquivada', async () => {
      const archived = await createAccount(userId, 'Conta antiga', true);
      await entry('2026-11-10', -1000, { accountId: archived.id });

      const { body } = await get<PageJson>(`/transactions?${NOVEMBER}`);

      expect(body.items[0]?.account.name).toBe('Conta antiga');
    });

    it('pagina de 50 em 50, contando a transferência como uma linha', async () => {
      await transfer('2026-11-30', 1000);
      for (let day = 1; day <= 25; day++) {
        const date = `2026-11-${String(day).padStart(2, '0')}`;
        await entry(date, -100);
        await entry(date, -200);
      }

      const first = await get<PageJson>(`/transactions?${NOVEMBER}`);
      const second = await get<PageJson>(`/transactions?${NOVEMBER}&offset=50`);

      expect(first.body.items).toHaveLength(50);
      expect(first.body.items[0]?.type).toBe('TRANSFER');
      expect(first.body.nextOffset).toBe(50);
      expect(second.body.items).toHaveLength(1);
      expect(second.body.items[0]?.date).toBe('2026-11-01');
      expect(second.body.nextOffset).toBeNull();
      const ids = [...first.body.items, ...second.body.items].map((item) => item.id);
      expect(new Set(ids).size).toBe(51);
    });

    it('não mostra transações de outro usuário', async () => {
      const otherAccount = await createAccount(otherUserId, 'Conta dela');
      await prisma.transaction.create({
        data: {
          userId: otherUserId,
          accountId: otherAccount.id,
          type: 'EXPENSE',
          amount: -999,
          date: toDbDate('2026-11-10'),
          description: 'Dela',
        },
      });

      const { body } = await get<PageJson>(`/transactions?${NOVEMBER}`);

      expect(body.items).toEqual([]);
    });

    it.each([
      ['sem período', '/transactions', TRANSACTION_MESSAGES.periodInvalid],
      [
        'com período invertido',
        '/transactions?from=2026-11-30&to=2026-11-01',
        TRANSACTION_MESSAGES.periodInvalid,
      ],
      [
        'com dia inexistente',
        '/transactions?from=2026-02-30&to=2026-03-31',
        TRANSACTION_MESSAGES.periodInvalid,
      ],
      [
        'com offset negativo',
        `/transactions?${NOVEMBER}&offset=-1`,
        PAGINATION_MESSAGES.offsetInvalid,
      ],
      [
        'com offset em texto',
        `/transactions?${NOVEMBER}&offset=abc`,
        PAGINATION_MESSAGES.offsetInvalid,
      ],
    ])('responde 400 %s', async (_, path, message) => {
      const { status, body } = await get<{ message: string }>(path);

      expect(status).toBe(400);
      expect(body).toEqual({ message });
    });
  });

  describe('GET /transactions/summary', () => {
    it('soma o período inteiro, além da primeira página', async () => {
      for (let day = 1; day <= 30; day++) {
        const date = `2026-11-${String(day).padStart(2, '0')}`;
        await entry(date, -100);
        await entry(date, -200);
      }
      await entry('2026-11-05', 685000);
      await entry('2026-10-31', 999999);

      const { status, body } = await get<SummaryJson>(`/transactions/summary?${NOVEMBER}`);

      expect(status).toBe(200);
      expect(body).toMatchObject({
        income: 685000,
        expense: 9000,
        incomeCount: 1,
        expenseCount: 60,
        transferCount: 0,
      });
      expect(body.days).toHaveLength(30);
      expect(body.days[0]).toEqual({ date: '2026-11-30', total: -300 });
      expect(body.days.find((day) => day.date === '2026-11-05')?.total).toBe(684700);
    });

    it('deixa a transferência fora das entradas, das saídas e do total do dia', async () => {
      await entry('2026-11-16', -5000);
      await transfer('2026-11-16', 150000);
      await transfer('2026-11-14', 20000);

      const { body } = await get<SummaryJson>(`/transactions/summary?${NOVEMBER}`);

      expect(body).toEqual({
        income: 0,
        expense: 5000,
        incomeCount: 0,
        expenseCount: 1,
        transferCount: 2,
        days: [
          { date: '2026-11-16', total: -5000 },
          { date: '2026-11-14', total: null },
        ],
      });
    });

    it('não soma transações de outro usuário', async () => {
      const otherAccount = await createAccount(otherUserId, 'Conta dela');
      await prisma.transaction.create({
        data: {
          userId: otherUserId,
          accountId: otherAccount.id,
          type: 'EXPENSE',
          amount: -999,
          date: toDbDate('2026-11-10'),
          description: 'Dela',
        },
      });

      const { body } = await get<SummaryJson>(`/transactions/summary?${NOVEMBER}`);

      expect(body).toEqual({
        income: 0,
        expense: 0,
        incomeCount: 0,
        expenseCount: 0,
        transferCount: 0,
        days: [],
      });
    });

    it('responde 400 com período inválido', async () => {
      const { status, body } = await get<{ message: string }>(
        '/transactions/summary?from=2026-11-30',
      );

      expect(status).toBe(400);
      expect(body).toEqual({ message: TRANSACTION_MESSAGES.periodInvalid });
    });
  });
});
