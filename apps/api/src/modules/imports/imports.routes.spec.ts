import {
  addDays,
  CATEGORY_COLORS,
  IMPORT_MESSAGES,
  MAX_INITIAL_BALANCE,
  today,
  TRANSACTION_MESSAGES,
} from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `imports-${crypto.randomUUID()}@test.local`;

type ImportJson = {
  id: string;
  fileName: string;
  account: { id: string; name: string };
  transactionCount: number;
  income: number;
  expense: number;
  balanceAdjustment: number;
  initialBalance: number;
  balance: number;
};

type Row = {
  line: number;
  date: string;
  amount: number;
  description: string;
  categoryId: string;
  note: string | null;
};

describe('/imports', () => {
  let server: TestServer;
  let userId: string;
  let accountId: string;
  let marketId: string;
  let salaryId: string;
  const day = today();
  const yesterday = addDays(day, -1);

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    accountId = (
      await prisma.account.create({
        data: { userId, name: 'Nubank', type: 'CHECKING', initialBalance: 100000 },
      })
    ).id;
    marketId = (
      await prisma.category.create({
        data: { userId, name: 'Mercado', type: 'EXPENSE', color: CATEGORY_COLORS.food },
      })
    ).id;
    salaryId = (
      await prisma.category.create({
        data: { userId, name: 'Salário', type: 'INCOME', color: CATEGORY_COLORS.food },
      })
    ).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  async function call<T>(method: string, path: string, body?: unknown) {
    const response = await fetch(`${server.baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie: sessionCookie(userId) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as T };
  }

  function expenseRow(line: number, change: Partial<Row> = {}): Row {
    return {
      line,
      date: yesterday,
      amount: -6860,
      description: `Mercado ${line}`,
      categoryId: marketId,
      note: null,
      ...change,
    };
  }

  function incomeRow(line: number, change: Partial<Row> = {}): Row {
    return expenseRow(line, { amount: 500000, categoryId: salaryId, ...change });
  }

  function importBody(rows: Row[], change: Record<string, unknown> = {}) {
    return { accountId, fileName: 'extrato.csv', keepBalance: true, tags: [], rows, ...change };
  }

  async function balanceOf(id: string) {
    const { body } = await call<{ id: string; balance: number; initialBalance: number }[]>(
      'GET',
      '/accounts',
    );
    return body.find((account) => account.id === id)!;
  }

  describe('POST /imports', () => {
    it('grava receitas e despesas com o sinal certo, a nota e o lote', async () => {
      const { status, body } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([expenseRow(2, { note: 'feira' }), incomeRow(3)], { keepBalance: false }),
      );

      expect(status).toBe(201);
      expect(body).toMatchObject({
        fileName: 'extrato.csv',
        account: { id: accountId, name: 'Nubank' },
        transactionCount: 2,
        income: 500000,
        expense: 6860,
        balanceAdjustment: 0,
      });
      const saved = await prisma.transaction.findMany({
        where: { importBatchId: body.id },
        orderBy: { amount: 'asc' },
      });
      expect(saved.map((item) => [item.type, item.amount, item.note, item.categoryId])).toEqual([
        ['EXPENSE', -6860, 'feira', marketId],
        ['INCOME', 500000, null, salaryId],
      ]);
      expect(await prisma.importBatch.findUnique({ where: { id: body.id } })).toMatchObject({
        userId,
        accountId,
        transactionCount: 2,
      });
    });

    it('aplica as tags a todas as transações do lote, criando as que faltam', async () => {
      await prisma.tag.create({ data: { userId, name: 'casa', key: 'casa' } });

      const { body } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([expenseRow(2), expenseRow(3)], { tags: ['casa', 'importado-nov'] }),
      );

      const links = await prisma.transactionTag.findMany({
        where: { transaction: { importBatchId: body.id } },
        include: { tag: true },
      });
      expect(links).toHaveLength(4);
      expect(new Set(links.map((link) => link.tag.name))).toEqual(
        new Set(['casa', 'importado-nov']),
      );
      expect(await prisma.tag.count({ where: { userId } })).toBe(2);
    });

    it('com "Manter o saldo", o saldo de hoje não muda e a linha futura fica fora do ajuste', async () => {
      const before = await balanceOf(accountId);

      const { body } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([
          expenseRow(2),
          incomeRow(3),
          expenseRow(4, { date: addDays(day, 5), amount: -1000 }),
        ]),
      );

      expect(body.balanceAdjustment).toBe(-(500000 - 6860));
      expect(body.initialBalance).toBe(100000 - (500000 - 6860));
      expect(body.balance).toBe(before.balance);
      expect((await balanceOf(accountId)).balance).toBe(before.balance);
    });

    it('sem "Manter o saldo", o saldo muda pelo total e o saldo inicial fica igual', async () => {
      const { body } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([expenseRow(2), incomeRow(3)], { keepBalance: false }),
      );

      expect(body.initialBalance).toBe(100000);
      expect(body.balance).toBe(100000 + 500000 - 6860);
    });

    it('com uma linha de categoria do tipo errado, nada é gravado, nem o lote nem o ajuste', async () => {
      const { status, body } = await call<{ message: string }>(
        'POST',
        '/imports',
        importBody([expenseRow(2), incomeRow(7, { categoryId: marketId })]),
      );

      expect(status).toBe(400);
      expect(body.message).toBe(
        IMPORT_MESSAGES.rowError(7, TRANSACTION_MESSAGES.categoryWrongType.INCOME),
      );
      expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
      expect(await prisma.importBatch.count({ where: { userId } })).toBe(0);
      expect((await balanceOf(accountId)).initialBalance).toBe(100000);
    });

    it('com uma linha inválida, responde o motivo com o número da linha', async () => {
      const { status, body } = await call<{ message: string }>(
        'POST',
        '/imports',
        importBody([expenseRow(2), expenseRow(9, { amount: 0 })]),
      );

      expect(status).toBe(400);
      expect(body.message).toBe(IMPORT_MESSAGES.rowError(9, IMPORT_MESSAGES.amountZero));
    });

    it('recusa o ajuste que levaria o saldo inicial além do limite, sem gravar nada', async () => {
      await prisma.account.update({
        where: { id: accountId },
        data: { initialBalance: -MAX_INITIAL_BALANCE + 100 },
      });

      const { status, body } = await call<{ message: string }>(
        'POST',
        '/imports',
        importBody([incomeRow(2, { amount: 1000 })]),
      );

      expect(status).toBe(400);
      expect(body.message).toBe(IMPORT_MESSAGES.adjustmentTooLarge);
      expect(await prisma.importBatch.count({ where: { userId } })).toBe(0);
      expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
      expect((await balanceOf(accountId)).initialBalance).toBe(-MAX_INITIAL_BALANCE + 100);
    });

    it('recusa conta arquivada', async () => {
      await prisma.account.update({ where: { id: accountId }, data: { archivedAt: new Date() } });

      const { status, body } = await call<{ message: string }>(
        'POST',
        '/imports',
        importBody([expenseRow(2)]),
      );

      expect(status).toBe(400);
      expect(body.message).toBe(TRANSACTION_MESSAGES.accountArchived);
    });

    it('aceita 1.000 linhas com nota, acima do limite de corpo das outras rotas', async () => {
      const rows = Array.from({ length: 1000 }, (_, index) =>
        expenseRow(index + 2, { amount: -100, note: 'n'.repeat(200) }),
      );
      expect(JSON.stringify(importBody(rows)).length).toBeGreaterThan(100 * 1024);

      const { status, body } = await call<ImportJson>('POST', '/imports', importBody(rows));

      expect(status).toBe(201);
      expect(body.transactionCount).toBe(1000);
    });

    it('as importadas aparecem no extrato, no resumo e no acompanhamento de orçamentos', async () => {
      await call('POST', '/imports', importBody([expenseRow(2), incomeRow(3)]));
      const period = `from=${yesterday}&to=${yesterday}`;

      const list = await call<{ items: { description: string }[] }>(
        'GET',
        `/transactions?${period}`,
      );
      const summary = await call<{ income: number; expense: number }>(
        'GET',
        `/transactions/summary?${period}`,
      );
      const progress = await call<{ categories: { categoryId: string; spent: number }[] }>(
        'GET',
        `/budgets/progress?month=${yesterday.slice(0, 7)}`,
      );

      expect(list.body.items.map((item) => item.description).sort()).toEqual([
        'Mercado 2',
        'Mercado 3',
      ]);
      expect(summary.body).toMatchObject({ income: 500000, expense: 6860 });
      expect(progress.body.categories).toContainEqual(
        expect.objectContaining({ categoryId: marketId, spent: 6860 }),
      );
    });

    it('a importada pode ser editada e excluída como qualquer outra', async () => {
      const { body } = await call<ImportJson>('POST', '/imports', importBody([expenseRow(2)]));
      const [saved] = await prisma.transaction.findMany({ where: { importBatchId: body.id } });

      const edited = await call('PUT', `/transactions/${saved!.id}`, {
        type: 'EXPENSE',
        amount: 100,
        date: yesterday,
        description: 'Editada',
        accountId,
        categoryId: marketId,
      });
      const removed = await fetch(`${server.baseUrl}/transactions/${saved!.id}`, {
        method: 'DELETE',
        headers: { cookie: sessionCookie(userId) },
      });

      expect(edited.status).toBe(200);
      expect(removed.status).toBe(204);
    });
  });

  describe('POST /imports/duplicates', () => {
    it('devolve os índices das linhas iguais a transações da conta', async () => {
      await call('POST', '/imports', importBody([expenseRow(2)]));

      const { status, body } = await call('POST', '/imports/duplicates', {
        accountId,
        rows: [
          { date: yesterday, amount: -100, description: 'Outra' },
          { date: yesterday, amount: -6860, description: 'MERCADO  2' },
        ],
      });

      expect(status).toBe(200);
      expect(body).toEqual({ duplicates: [1] });
    });
  });

  describe('GET /imports/:id', () => {
    it('traz o arquivo, a conta, as contagens e o período das que ainda existem', async () => {
      const { body: created } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([
          expenseRow(2, { date: addDays(day, -10) }),
          expenseRow(3),
          expenseRow(4, { date: addDays(day, -20) }),
        ]),
      );
      const oldest = await prisma.transaction.findFirst({
        where: { importBatchId: created.id },
        orderBy: { date: 'asc' },
      });
      await prisma.transaction.delete({ where: { id: oldest!.id } });

      const { status, body } = await call('GET', `/imports/${created.id}`);

      expect(status).toBe(200);
      expect(body).toMatchObject({
        id: created.id,
        fileName: 'extrato.csv',
        account: { id: accountId, name: 'Nubank' },
        transactionCount: 3,
        remainingCount: 2,
        firstDate: addDays(day, -10),
        lastDate: yesterday,
      });
    });

    it('lote esvaziado vem sem período', async () => {
      const { body: created } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([expenseRow(2)]),
      );
      await prisma.transaction.deleteMany({ where: { importBatchId: created.id } });

      const { body } = await call('GET', `/imports/${created.id}`);

      expect(body).toMatchObject({ remainingCount: 0, firstDate: null, lastDate: null });
    });

    it('id inexistente ou malformado é 404', async () => {
      for (const id of [crypto.randomUUID(), 'abc']) {
        const { status, body } = await call('GET', `/imports/${id}`);
        expect(status).toBe(404);
        expect(body).toEqual({ message: IMPORT_MESSAGES.batchNotFound });
      }
    });
  });

  describe('DELETE /imports/:id', () => {
    it('apaga as transações (mesmo editadas), soma de volta o ajuste e apaga o lote', async () => {
      const { body: created } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([expenseRow(2), incomeRow(3)]),
      );
      const [first] = await prisma.transaction.findMany({ where: { importBatchId: created.id } });
      await prisma.transaction.update({
        where: { id: first!.id },
        data: { description: 'Editada' },
      });
      // O usuário mexe no saldo inicial depois da importação
      await prisma.account.update({
        where: { id: accountId },
        data: { initialBalance: { increment: 2000 } },
      });

      const { status, body } = await call('DELETE', `/imports/${created.id}`);

      expect(status).toBe(200);
      expect(body).toEqual({ removedCount: 2, initialBalance: 100000 + 2000 });
      expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
      expect(await prisma.importBatch.findUnique({ where: { id: created.id } })).toBeNull();
    });

    it('lote esvaziado à mão ainda desfaz o ajuste', async () => {
      const { body: created } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([incomeRow(2)]),
      );
      await prisma.transaction.deleteMany({ where: { importBatchId: created.id } });

      const { body } = await call('DELETE', `/imports/${created.id}`);

      expect(body).toEqual({ removedCount: 0, initialBalance: 100000 });
    });

    it('desfazer de novo é 404', async () => {
      const { body: created } = await call<ImportJson>(
        'POST',
        '/imports',
        importBody([expenseRow(2)]),
      );
      await call('DELETE', `/imports/${created.id}`);

      const { status } = await call('DELETE', `/imports/${created.id}`);

      expect(status).toBe(404);
    });
  });
});
