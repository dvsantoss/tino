import { ACCOUNT_MESSAGES, addMonths, today, type AccountType } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `accounts-${crypto.randomUUID()}@test.local`;
const otherEmail = `accounts-other-${crypto.randomUUID()}@test.local`;

describe('/accounts', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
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

  function createAccountFor(ownerId: string, name: string, type: AccountType = 'CHECKING') {
    return prisma.account.create({ data: { userId: ownerId, name, type, initialBalance: 1000 } });
  }

  function createTransaction(ownerId: string, accountId: string) {
    return prisma.transaction.create({
      data: {
        userId: ownerId,
        accountId,
        type: 'EXPENSE',
        amount: -500,
        date: new Date('2026-11-20'),
        description: 'Mercado',
      },
    });
  }

  describe('POST', () => {
    it('cria a conta e devolve os dados dela', async () => {
      const response = await request('POST', '/accounts', {
        name: '  Conta corrente ',
        type: 'CHECKING',
        initialBalance: 123456,
      });

      expect(response.status).toBe(201);
      const account = (await response.json()) as { id: string };
      expect(account).toEqual({
        id: expect.any(String) as string,
        name: 'Conta corrente',
        type: 'CHECKING',
        initialBalance: 123456,
        archived: false,
        balance: 123456,
        balanceHistory: Array<number>(7).fill(123456),
        lastTransactionDate: null,
      });
      expect(await prisma.account.findUnique({ where: { id: account.id } })).toMatchObject({
        userId,
      });
    });

    it('usa saldo inicial zero quando ele não vem', async () => {
      const response = await request('POST', '/accounts', { name: 'Carteira', type: 'CASH' });

      expect(await response.json()).toMatchObject({ initialBalance: 0 });
    });

    it('guarda a dívida do cartão como valor negativo', async () => {
      const response = await request('POST', '/accounts', {
        name: 'Cartão',
        type: 'CREDIT_CARD',
        initialBalance: -128490,
      });

      expect(await response.json()).toMatchObject({ type: 'CREDIT_CARD', initialBalance: -128490 });
    });

    it('ignora o id de usuário vindo no corpo', async () => {
      const response = await request('POST', '/accounts', {
        name: 'Carteira',
        type: 'CASH',
        userId: otherUserId,
      });
      const { id } = (await response.json()) as { id: string };

      expect((await prisma.account.findUnique({ where: { id } }))?.userId).toBe(userId);
    });

    it('recusa dados inválidos com a mensagem do campo e não grava nada', async () => {
      const response = await request('POST', '/accounts', { name: ' ', type: 'CASH' });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: ACCOUNT_MESSAGES.nameRequired });
      expect(await prisma.account.count({ where: { userId } })).toBe(0);
    });

    it('recusa nome repetido, sem diferenciar maiúsculas, inclusive de conta arquivada', async () => {
      const archived = await createAccountFor(userId, 'Carteira');
      await prisma.account.update({ where: { id: archived.id }, data: { archivedAt: new Date() } });

      const response = await request('POST', '/accounts', { name: 'CARTEIRA', type: 'CASH' });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ message: ACCOUNT_MESSAGES.nameTaken });
    });

    it('aceita o mesmo nome que uma conta de outro usuário', async () => {
      await createAccountFor(otherUserId, 'Carteira');

      const response = await request('POST', '/accounts', { name: 'Carteira', type: 'CASH' });

      expect(response.status).toBe(201);
    });
  });

  describe('GET', () => {
    it('lista só as contas do usuário, na ordem de criação, com as arquivadas marcadas', async () => {
      const first = await createAccountFor(userId, 'Conta corrente');
      const second = await createAccountFor(userId, 'Reserva', 'SAVINGS');
      await prisma.account.update({ where: { id: second.id }, data: { archivedAt: new Date() } });
      await createAccountFor(otherUserId, 'Conta da outra');

      const response = await request('GET', '/accounts');

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([
        {
          id: first.id,
          name: 'Conta corrente',
          type: 'CHECKING',
          initialBalance: 1000,
          archived: false,
          balance: 1000,
          balanceHistory: Array<number>(7).fill(1000),
          lastTransactionDate: null,
        },
        {
          id: second.id,
          name: 'Reserva',
          type: 'SAVINGS',
          initialBalance: 1000,
          archived: true,
          balance: 1000,
          balanceHistory: Array<number>(7).fill(1000),
          lastTransactionDate: null,
        },
      ]);
    });

    it('calcula saldo, histórico e última transação até hoje', async () => {
      const account = await createAccountFor(userId, 'Conta');
      const day = today();
      const addTransaction = (ownerId: string, amount: number, date: string) =>
        prisma.transaction.create({
          data: {
            userId: ownerId,
            accountId: account.id,
            type: amount > 0 ? 'INCOME' : 'EXPENSE',
            amount,
            date: new Date(date),
            description: 'x',
          },
        });
      await addTransaction(userId, 5000, addMonths(day, -2));
      await addTransaction(userId, -3000, addMonths(day, -2));
      await addTransaction(userId, -400, addMonths(day, 1));
      await addTransaction(otherUserId, -9999, day);

      const [listed] = (await (await request('GET', '/accounts')).json()) as {
        balance: number;
        balanceHistory: number[];
        lastTransactionDate: string | null;
      }[];

      expect(listed!.balance).toBe(3000);
      expect(listed!.balanceHistory).toHaveLength(7);
      expect(listed!.balanceHistory.at(-1)).toBe(listed!.balance);
      expect(listed!.balanceHistory[0]).toBe(1000);
      expect(listed!.lastTransactionDate).toBe(addMonths(day, -2));
    });
  });

  describe('GET /net-worth-history', () => {
    type History = { points: { date: string; amount: number }[] };

    const getHistory = async () =>
      (await request('GET', '/accounts/net-worth-history')).json() as Promise<History>;

    function transactionOn(
      ownerId: string,
      accountId: string,
      type: 'INCOME' | 'EXPENSE' | 'TRANSFER',
      amount: number,
      date: string,
    ) {
      return prisma.transaction.create({
        data: { userId: ownerId, accountId, type, amount, date: new Date(date), description: 'x' },
      });
    }

    it('devolve 12 pontos em ordem, terminando hoje', async () => {
      await createAccountFor(userId, 'Corrente');

      const response = await request('GET', '/accounts/net-worth-history');
      const { points } = (await response.json()) as History;

      expect(response.status).toBe(200);
      expect(points).toHaveLength(12);
      expect(points.at(-1)?.date).toBe(today());
      const dates = points.map((point) => point.date);
      expect(dates).toEqual([...dates].sort());
    });

    it('o último ponto é a soma dos saldos das contas ativas', async () => {
      const checking = await createAccountFor(userId, 'Corrente');
      const savings = await createAccountFor(userId, 'Reserva', 'SAVINGS');
      await createAccountFor(userId, 'Cartão', 'CREDIT_CARD');
      await transactionOn(userId, checking.id, 'INCOME', 5000, addMonths(today(), -2));
      await transactionOn(userId, savings.id, 'EXPENSE', -700, addMonths(today(), -1));

      const accounts = (await (await request('GET', '/accounts')).json()) as { balance: number }[];
      const { points } = await getHistory();

      expect(points.at(-1)?.amount).toBe(accounts.reduce((sum, a) => sum + a.balance, 0));
      expect(points.at(-1)?.amount).toBe(3000 + 5000 - 700);
    });

    it('a transferência entre contas não muda nenhum ponto', async () => {
      const from = await createAccountFor(userId, 'Corrente');
      const to = await createAccountFor(userId, 'Reserva', 'SAVINGS');
      const date = addMonths(today(), -3);
      await transactionOn(userId, from.id, 'TRANSFER', -200, date);
      await transactionOn(userId, to.id, 'TRANSFER', 200, date);

      const { points } = await getHistory();

      expect(points.map((point) => point.amount)).toEqual(Array(12).fill(2000));
    });

    it('deixa de fora a transação futura', async () => {
      const account = await createAccountFor(userId, 'Corrente');
      await transactionOn(userId, account.id, 'EXPENSE', -900, addMonths(today(), 1));

      const { points } = await getHistory();

      expect(points.at(-1)?.amount).toBe(1000);
    });

    it('deixa de fora a conta arquivada', async () => {
      await createAccountFor(userId, 'Corrente');
      const archived = await createAccountFor(userId, 'Antiga');
      await prisma.account.update({ where: { id: archived.id }, data: { archivedAt: new Date() } });

      const { points } = await getHistory();

      expect(points.map((point) => point.amount)).toEqual(Array(12).fill(1000));
    });

    it('não conta contas nem transações de outro usuário', async () => {
      const mine = await createAccountFor(userId, 'Corrente');
      const theirs = await createAccountFor(otherUserId, 'Da outra');
      await transactionOn(otherUserId, theirs.id, 'INCOME', 9000, addMonths(today(), -1));
      await transactionOn(otherUserId, mine.id, 'INCOME', 9000, addMonths(today(), -1));

      const { points } = await getHistory();

      expect(points.map((point) => point.amount)).toEqual(Array(12).fill(1000));
    });
  });

  describe('PATCH', () => {
    it('edita nome, tipo e saldo inicial', async () => {
      const account = await createAccountFor(userId, 'Conta');

      const response = await request('PATCH', `/accounts/${account.id}`, {
        name: 'Cartão principal',
        type: 'CREDIT_CARD',
        initialBalance: -5000,
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        name: 'Cartão principal',
        type: 'CREDIT_CARD',
        initialBalance: -5000,
      });
    });

    it('editar o saldo inicial desloca o saldo atual e o histórico', async () => {
      const account = await createAccountFor(userId, 'Conta');
      await prisma.transaction.create({
        data: {
          userId,
          accountId: account.id,
          type: 'EXPENSE',
          amount: -300,
          date: new Date(addMonths(today(), -1)),
          description: 'x',
        },
      });

      const response = await request('PATCH', `/accounts/${account.id}`, { initialBalance: 5000 });

      expect(await response.json()).toMatchObject({
        balance: 4700,
        balanceHistory: [5000, 5000, 5000, 5000, 5000, 4700, 4700],
      });
    });

    it('mantém o próprio nome ao salvar sem mudá-lo', async () => {
      const account = await createAccountFor(userId, 'Carteira');

      const response = await request('PATCH', `/accounts/${account.id}`, { name: 'carteira' });

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ name: 'carteira' });
    });

    it('recusa renomear para o nome de outra conta do usuário', async () => {
      await createAccountFor(userId, 'Carteira');
      const account = await createAccountFor(userId, 'Conta');

      const response = await request('PATCH', `/accounts/${account.id}`, { name: 'carteira' });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ message: ACCOUNT_MESSAGES.nameTaken });
    });

    it('arquiva e desarquiva, mantendo as transações', async () => {
      const account = await createAccountFor(userId, 'Conta');
      await createTransaction(userId, account.id);

      const archived = await request('PATCH', `/accounts/${account.id}`, { archived: true });
      const { archivedAt } = await prisma.account.findUniqueOrThrow({ where: { id: account.id } });
      await request('PATCH', `/accounts/${account.id}`, { archived: true });
      const archivedAgain = await prisma.account.findUniqueOrThrow({ where: { id: account.id } });

      expect(await archived.json()).toMatchObject({ archived: true });
      expect(archivedAgain.archivedAt).toEqual(archivedAt);
      expect(await prisma.transaction.count({ where: { accountId: account.id } })).toBe(1);

      const unarchived = await request('PATCH', `/accounts/${account.id}`, { archived: false });

      expect(await unarchived.json()).toMatchObject({ archived: false });
    });

    it('recusa corpo vazio', async () => {
      const account = await createAccountFor(userId, 'Conta');

      const response = await request('PATCH', `/accounts/${account.id}`, {});

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE', () => {
    it('exclui conta sem transações', async () => {
      const account = await createAccountFor(userId, 'Conta');

      const response = await request('DELETE', `/accounts/${account.id}`);

      expect(response.status).toBe(204);
      expect(await prisma.account.findUnique({ where: { id: account.id } })).toBeNull();
    });

    it('recusa excluir conta com transações e não apaga nada', async () => {
      const account = await createAccountFor(userId, 'Conta');
      await createTransaction(userId, account.id);

      const response = await request('DELETE', `/accounts/${account.id}`);

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ message: ACCOUNT_MESSAGES.hasTransactions });
      expect(await prisma.account.findUnique({ where: { id: account.id } })).not.toBeNull();
    });
  });

  describe('conta de outro usuário ou inexistente', () => {
    it.each([
      ['PATCH', { name: 'Minha agora' }],
      ['PATCH', { archived: true }],
      ['DELETE', undefined],
    ])('%s responde não encontrada e não muda nada', async (method, body) => {
      const account = await createAccountFor(otherUserId, 'Conta da outra');

      const response = await request(method, `/accounts/${account.id}`, body);

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ message: ACCOUNT_MESSAGES.notFound });
      expect(await prisma.account.findUnique({ where: { id: account.id } })).toMatchObject({
        name: 'Conta da outra',
        archivedAt: null,
      });
    });

    it.each(['abc', crypto.randomUUID()])('id %s responde não encontrada', async (id) => {
      const response = await request('DELETE', `/accounts/${id}`);

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ message: ACCOUNT_MESSAGES.notFound });
    });
  });
});
