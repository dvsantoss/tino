import { ACCOUNT_MESSAGES, type AccountType } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `accounts-${crypto.randomUUID()}@test.local`;
const otherEmail = `accounts-other-${crypto.randomUUID()}@test.local`;

describe('/accounts', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;

  beforeAll(async () => {
    server = await startTestServer({ devUserEmail: email });
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Davi', email, passwordHash: 'x' } })).id;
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
      headers: { 'content-type': 'application/json' },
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
        },
        { id: second.id, name: 'Reserva', type: 'SAVINGS', initialBalance: 1000, archived: true },
      ]);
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
