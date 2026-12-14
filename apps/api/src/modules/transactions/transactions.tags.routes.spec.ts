import { CATEGORY_COLORS, TAG_MESSAGES, TRANSACTION_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `transactions-tags-${crypto.randomUUID()}@test.local`;
const otherEmail = `transactions-tags-other-${crypto.randomUUID()}@test.local`;

const DATE = '2026-11-10';
const NOVEMBER = 'from=2026-11-01&to=2026-11-30';

type TagJson = { id: string; name: string };
type WithTags = { id: string; description: string; tags: TagJson[] };
type PageJson = { items: WithTags[] };

describe('tags em /transactions', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let savingsId: string;
  let marketId: string;
  let salaryId: string;

  beforeAll(async () => {
    server = await startTestServer();
  });

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    otherUserId = (
      await prisma.user.create({ data: { name: 'Outra', email: otherEmail, passwordHash: 'x' } })
    ).id;
    checkingId = (await createAccount(userId, 'Conta corrente')).id;
    savingsId = (await createAccount(userId, 'Reserva')).id;
    marketId = (await createCategory(userId, 'Mercado', 'EXPENSE')).id;
    salaryId = (await createCategory(userId, 'Salário', 'INCOME')).id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [email, otherEmail] } } });
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  function createAccount(ownerId: string, name: string) {
    return prisma.account.create({
      data: { userId: ownerId, name, type: 'CHECKING', initialBalance: 0 },
    });
  }

  function createCategory(ownerId: string, name: string, type: 'EXPENSE' | 'INCOME') {
    return prisma.category.create({
      data: { userId: ownerId, name, type, color: CATEGORY_COLORS.food },
    });
  }

  async function send<T>(method: string, path: string, body?: unknown, ownerId = userId) {
    const response = await fetch(`${server.baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', cookie: sessionCookie(ownerId) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as T };
  }

  function expense(description: string, tags?: string[], categoryId = marketId) {
    return send<WithTags>('POST', '/transactions', {
      type: 'EXPENSE',
      amount: 1000,
      date: DATE,
      description,
      accountId: checkingId,
      categoryId,
      ...(tags && { tags }),
    });
  }

  function transfer(tags: string[]) {
    return send<WithTags>('POST', '/transactions', {
      type: 'TRANSFER',
      amount: 5000,
      date: DATE,
      accountId: checkingId,
      toAccountId: savingsId,
      tags,
    });
  }

  const names = (tags: TagJson[]) => tags.map(({ name }) => name);

  async function linkedNames(transactionId: string): Promise<string[]> {
    const links = await prisma.transactionTag.findMany({
      where: { transactionId },
      select: { tag: { select: { name: true } } },
    });
    return links.map(({ tag }) => tag.name).sort();
  }

  async function descriptions(query: string): Promise<string[]> {
    const { status, body } = await send<PageJson>('GET', `/transactions?${NOVEMBER}&${query}`);
    expect(status).toBe(200);
    return body.items.map((item) => item.description).sort();
  }

  describe('criar e editar', () => {
    it('cria as tags novas e devolve em ordem alfabética, sem o #', async () => {
      const { status, body } = await expense('Mercado', ['Viagem-Recife', '#namorada']);

      expect(status).toBe(201);
      expect(names(body.tags)).toEqual(['namorada', 'Viagem-Recife']);
      expect(await prisma.tag.count({ where: { userId } })).toBe(2);
    });

    it('sem tags no corpo, grava sem tags', async () => {
      const { status, body } = await expense('Mercado');

      expect(status).toBe(201);
      expect(body.tags).toEqual([]);
    });

    it('usa a tag existente quando o nome só muda maiúsculas, acentos ou o #', async () => {
      const first = await expense('Mercado', ['Viagem-Recife']);
      const second = await expense('Feira', ['#viágem-recife', 'VIAGEM-RECIFE']);

      expect(second.body.tags).toEqual(first.body.tags);
      expect(names(second.body.tags)).toEqual(['Viagem-Recife']);
      expect(await prisma.tag.count({ where: { userId } })).toBe(1);
    });

    it('não usa a tag de outro usuário com o mesmo nome', async () => {
      const theirs = await prisma.tag.create({
        data: { userId: otherUserId, name: 'viagem', key: 'viagem' },
      });

      const { body } = await expense('Mercado', ['viagem']);

      expect(body.tags[0]!.id).not.toBe(theirs.id);
      expect(await prisma.transactionTag.count({ where: { tagId: theirs.id } })).toBe(0);
    });

    it('no PUT, a lista substitui as tags, e a tag removida continua existindo', async () => {
      const { body: created } = await expense('Mercado', ['viagem', 'namorada']);

      const { status, body } = await send<WithTags>('PUT', `/transactions/${created.id}`, {
        type: 'EXPENSE',
        amount: 1000,
        date: DATE,
        description: 'Mercado',
        accountId: checkingId,
        categoryId: marketId,
        note: null,
        tags: ['namorada', 'trabalho'],
      });

      expect(status).toBe(200);
      expect(names(body.tags)).toEqual(['namorada', 'trabalho']);
      expect(await prisma.tag.count({ where: { userId } })).toBe(3);
    });

    it('o detalhe traz as tags', async () => {
      const { body: created } = await expense('Mercado', ['viagem']);

      const { body } = await send<WithTags>('GET', `/transactions/${created.id}`);

      expect(names(body.tags)).toEqual(['viagem']);
    });

    it.each([
      ['nome com símbolo', ['viagem!'], TAG_MESSAGES.nameInvalid],
      ['nome vazio', ['#'], TAG_MESSAGES.nameInvalid],
      ['nome longo', ['a'.repeat(31)], TAG_MESSAGES.nameInvalid],
      [
        'mais de 10 tags',
        Array.from({ length: 11 }, (_, index) => `tag${index}`),
        TAG_MESSAGES.tooMany,
      ],
    ])('responde 400 com %s, sem gravar nada', async (_, tags, message) => {
      const { status, body } = await expense('Mercado', tags);

      expect({ status, body }).toEqual({ status: 400, body: { message } });
      expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
      expect(await prisma.tag.count({ where: { userId } })).toBe(0);
    });
  });

  describe('transferência', () => {
    it('grava as mesmas tags nas duas pontas, na criação e na edição', async () => {
      const { status, body } = await transfer(['viagem', 'namorada']);
      expect(status).toBe(201);
      expect(names(body.tags)).toEqual(['namorada', 'viagem']);

      const legs = await prisma.transaction.findMany({ where: { userId, type: 'TRANSFER' } });
      for (const leg of legs) expect(await linkedNames(leg.id)).toEqual(['namorada', 'viagem']);

      const updated = await send<WithTags>('PUT', `/transactions/${body.id}`, {
        type: 'TRANSFER',
        amount: 5000,
        date: DATE,
        accountId: checkingId,
        toAccountId: savingsId,
        note: null,
        tags: ['trabalho'],
      });

      expect(names(updated.body.tags)).toEqual(['trabalho']);
      for (const leg of legs) expect(await linkedNames(leg.id)).toEqual(['trabalho']);
    });

    it('aparece uma vez no extrato, com as tags', async () => {
      await transfer(['viagem']);

      const { body } = await send<PageJson>('GET', `/transactions?${NOVEMBER}`);

      expect(body.items).toHaveLength(1);
      expect(names(body.items[0]!.tags)).toEqual(['viagem']);
    });
  });

  describe('filtro e busca', () => {
    let viagem: string;
    let namorada: string;

    beforeEach(async () => {
      viagem = (await expense('Restaurante', ['viagem'])).body.tags[0]!.id;
      namorada = (await expense('Farmácia', ['namorada'])).body.tags[0]!.id;
      await expense('Cinema', ['viagem', 'namorada']);
      await expense('Padaria');
      await send('POST', '/transactions', {
        type: 'INCOME',
        amount: 900,
        date: DATE,
        description: 'Reembolso',
        accountId: checkingId,
        categoryId: salaryId,
        tags: ['viagem'],
      });
    });

    it('traz as transações com alguma das tags escolhidas', async () => {
      expect(await descriptions(`tags=${viagem}`)).toEqual(['Cinema', 'Reembolso', 'Restaurante']);
      expect(await descriptions(`tags=${viagem},${namorada}`)).toEqual([
        'Cinema',
        'Farmácia',
        'Reembolso',
        'Restaurante',
      ]);
    });

    it('soma com os outros filtros, e o resumo acompanha', async () => {
      expect(await descriptions(`tags=${viagem}&types=EXPENSE`)).toEqual(['Cinema', 'Restaurante']);

      const { body } = await send<Record<string, number>>(
        'GET',
        `/transactions/summary?${NOVEMBER}&tags=${viagem}`,
      );
      expect(body).toMatchObject({ expense: 2000, expenseCount: 2, income: 900, incomeCount: 1 });
    });

    it('acha pelo nome da tag na busca, com ou sem #', async () => {
      expect(await descriptions('q=viagem')).toEqual(['Cinema', 'Reembolso', 'Restaurante']);
      expect(await descriptions(`q=${encodeURIComponent('#namo')}`)).toEqual([
        'Cinema',
        'Farmácia',
      ]);
    });

    it('ignora tag de outro usuário ou inexistente', async () => {
      const theirs = await prisma.tag.create({
        data: { userId: otherUserId, name: 'dela', key: 'dela' },
      });

      expect(await descriptions(`tags=${theirs.id}`)).toHaveLength(5);
      expect(await descriptions(`tags=${crypto.randomUUID()}`)).toHaveLength(5);
    });

    it('responde 400 com tag malformada', async () => {
      const { status, body } = await send('GET', `/transactions?${NOVEMBER}&tags=abc`);

      expect({ status, body }).toEqual({
        status: 400,
        body: { message: TRANSACTION_MESSAGES.filtersInvalid },
      });
    });
  });
});
