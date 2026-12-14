import { CATEGORY_COLORS, TAG_MESSAGES, tagKey } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `tags-${crypto.randomUUID()}@test.local`;

type TagJson = { id: string; name: string; transactionCount: number };

describe('/tags', () => {
  let server: TestServer;
  let userId: string;
  let checkingId: string;
  let savingsId: string;
  let marketId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    checkingId = (
      await prisma.account.create({ data: { userId, name: 'Conta corrente', type: 'CHECKING' } })
    ).id;
    savingsId = (
      await prisma.account.create({ data: { userId, name: 'Reserva', type: 'SAVINGS' } })
    ).id;
    marketId = (
      await prisma.category.create({
        data: { userId, name: 'Mercado', type: 'EXPENSE', color: CATEGORY_COLORS.food },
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

  async function send<T>(method: string, path: string, body?: unknown) {
    const response = await fetch(`${server.baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie: sessionCookie(userId) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : null) as T };
  }

  async function expense(description: string, tags: string[]) {
    const { body } = await send<{ id: string; tags: { id: string; name: string }[] }>(
      'POST',
      '/transactions',
      {
        type: 'EXPENSE',
        amount: 1000,
        date: '2026-11-10',
        description,
        accountId: checkingId,
        categoryId: marketId,
        tags,
      },
    );
    return body;
  }

  function createTag(name: string) {
    return prisma.tag.create({ data: { userId, name, key: tagKey(name) } });
  }

  describe('GET', () => {
    it('lista das mais usadas para as menos, e a transferência conta uma vez', async () => {
      await expense('Mercado', ['namorada', 'viagem']);
      await expense('Feira', ['viagem']);
      await createTag('Avulsa');
      await createTag('casa');
      await send('POST', '/transactions', {
        type: 'TRANSFER',
        amount: 500,
        date: '2026-11-10',
        accountId: checkingId,
        toAccountId: savingsId,
        tags: ['namorada'],
      });

      const { status, body } = await send<TagJson[]>('GET', '/tags');

      expect(status).toBe(200);
      expect(body.map(({ name, transactionCount }) => [name, transactionCount])).toEqual([
        ['namorada', 2],
        ['viagem', 2],
        ['Avulsa', 0],
        ['casa', 0],
      ]);
    });
  });

  describe('PUT /:id', () => {
    it('renomeia, e o novo nome aparece nas transações', async () => {
      const created = await expense('Mercado', ['viagem']);

      const { status, body } = await send('PUT', `/tags/${created.tags[0]!.id}`, {
        name: '#Viagem Recife',
      });
      const detail = await send<{ tags: { name: string }[] }>('GET', `/transactions/${created.id}`);

      expect(status).toBe(200);
      expect(body).toEqual({ id: created.tags[0]!.id, name: 'Viagem-Recife' });
      expect(detail.body.tags).toEqual([{ id: created.tags[0]!.id, name: 'Viagem-Recife' }]);
    });

    it('aceita trocar só maiúsculas ou acentos do próprio nome', async () => {
      const tag = await createTag('sao-paulo');

      const { status, body } = await send('PUT', `/tags/${tag.id}`, { name: 'São-Paulo' });

      expect(status).toBe(200);
      expect(body).toEqual({ id: tag.id, name: 'São-Paulo' });
    });

    it('recusa o nome de outra tag, sem alterar', async () => {
      const tag = await createTag('viagem');
      await createTag('Namorada');

      const { status, body } = await send('PUT', `/tags/${tag.id}`, { name: 'namoradá' });

      expect({ status, body }).toEqual({
        status: 409,
        body: { message: TAG_MESSAGES.nameTaken('namoradá') },
      });
      expect(await prisma.tag.findUnique({ where: { id: tag.id } })).toMatchObject({
        name: 'viagem',
      });
    });

    it('responde 400 com nome inválido e 404 com tag inexistente ou malformada', async () => {
      const tag = await createTag('viagem');

      const invalid = await send('PUT', `/tags/${tag.id}`, { name: 'a b!' });
      const missing = await send('PUT', `/tags/${crypto.randomUUID()}`, { name: 'x' });
      const malformed = await send('PUT', '/tags/abc', { name: 'x' });

      expect(invalid).toEqual({ status: 400, body: { message: TAG_MESSAGES.nameInvalid } });
      expect(missing).toEqual({ status: 404, body: { message: TAG_MESSAGES.tagNotFound } });
      expect(malformed.status).toBe(404);
    });
  });

  describe('DELETE /:id', () => {
    it('tira a tag das transações e mantém as transações', async () => {
      const created = await expense('Mercado', ['viagem', 'namorada']);
      const viagem = created.tags.find(({ name }) => name === 'viagem')!;

      const { status } = await send('DELETE', `/tags/${viagem.id}`);
      const detail = await send<{ description: string; amount: number; tags: unknown[] }>(
        'GET',
        `/transactions/${created.id}`,
      );

      expect(status).toBe(204);
      expect(detail.body).toMatchObject({ description: 'Mercado', amount: -1000 });
      expect(detail.body.tags).toEqual([{ id: expect.any(String) as string, name: 'namorada' }]);
      expect(await prisma.tag.count({ where: { userId } })).toBe(1);
    });

    it('responde 404 com tag inexistente', async () => {
      const { status } = await send('DELETE', `/tags/${crypto.randomUUID()}`);
      expect(status).toBe(404);
    });
  });
});
