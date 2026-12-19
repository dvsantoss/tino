import { CATEGORY_COLORS, toDbDate, TRANSACTION_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { sessionCookie } from '@shared/testing/session.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `filters-${crypto.randomUUID()}@test.local`;
const otherEmail = `filters-other-${crypto.randomUUID()}@test.local`;

const NOVEMBER = 'from=2026-11-01&to=2026-11-30';

type PageJson = {
  items: { description: string; type: string; amount: number }[];
  nextOffset: number | null;
};

type SummaryJson = {
  income: number;
  expense: number;
  incomeCount: number;
  expenseCount: number;
  transferCount: number;
  days: { date: string; total: number | null }[];
};

describe('busca e filtros em GET /transactions e /transactions/summary', () => {
  let server: TestServer;
  let userId: string;
  let otherUserId: string;
  let checkingId: string;
  let reserveId: string;
  let walletId: string;
  let leisureId: string;
  let showsId: string;
  let foodId: string;
  let salaryId: string;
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
    walletId = (await createAccount(userId, 'Carteira')).id;
    leisureId = (await createCategory(userId, 'Lazer', 'EXPENSE')).id;
    showsId = (await createCategory(userId, 'Shows e eventos', 'EXPENSE', leisureId)).id;
    foodId = (await createCategory(userId, 'Alimentação', 'EXPENSE')).id;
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

  async function descriptions(query: string): Promise<string[]> {
    const { status, body } = await get<PageJson>(`/transactions?${NOVEMBER}&${query}`);
    expect(status).toBe(200);
    return body.items.map((item) => item.description).sort();
  }

  function summary(query: string) {
    return get<SummaryJson>(`/transactions/summary?${NOVEMBER}&${query}`);
  }

  function createAccount(ownerId: string, name: string) {
    return prisma.account.create({
      data: { userId: ownerId, name, type: 'CHECKING', initialBalance: 0 },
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
    description: string,
    amount: number,
    options: { date?: string; note?: string; categoryId?: string; accountId?: string } = {},
  ) {
    return prisma.transaction.create({
      data: {
        userId,
        accountId: options.accountId ?? checkingId,
        categoryId: options.categoryId ?? (amount < 0 ? leisureId : salaryId),
        type: amount < 0 ? 'EXPENSE' : 'INCOME',
        amount,
        date: toDbDate(options.date ?? '2026-11-10'),
        description,
        note: options.note,
        createdAt: nextInstant(),
      },
    });
  }

  async function transfer(description: string, amount: number, from: string, to: string) {
    const base = {
      userId,
      type: 'TRANSFER' as const,
      date: toDbDate('2026-11-12'),
      description,
      transferId: crypto.randomUUID(),
      createdAt: nextInstant(),
    };
    await prisma.transaction.createMany({
      data: [
        { ...base, accountId: from, amount: -amount },
        { ...base, accountId: to, amount },
      ],
    });
  }

  describe('busca', () => {
    it('acha por trecho da descrição, da nota e da categoria, sem diferenciar maiúscula nem acento', async () => {
      await entry('Café da manhã', -1500, { categoryId: foodId });
      await entry('Padaria', -800, { categoryId: foodId, note: 'Pão de QUEIJO' });
      await entry('Ingresso', -38000, { categoryId: showsId });
      await entry('Salário', 500000);

      expect(await descriptions('q=CAFE')).toEqual(['Café da manhã']);
      expect(await descriptions('q=queijo')).toEqual(['Padaria']);
      expect(await descriptions('q=alimentacao')).toEqual(['Café da manhã', 'Padaria']);
      // A categoria-pai também conta: "Lazer › Shows e eventos"
      expect(await descriptions('q=lazer')).toEqual(['Ingresso']);
      expect(await descriptions('q=shows')).toEqual(['Ingresso']);
    });

    it('trata % e _ como texto, não como curinga', async () => {
      await entry('Desconto 10% no mercado', -900);
      await entry('Mercado', -1000);
      await entry('item_a', -200);
      await entry('itemba', -300);

      expect(await descriptions('q=10%25')).toEqual(['Desconto 10% no mercado']);
      expect(await descriptions('q=item_')).toEqual(['item_a']);
    });

    it('acha por valor até a casa digitada, de qualquer sinal', async () => {
      await entry('Sessenta e seis', -6600);
      await entry('Sessenta e seis e sessenta', -6660);
      await entry('Receita de 66,99', 6699);
      await entry('Sessenta e sete', -6700);

      expect(await descriptions('q=66')).toEqual([
        'Receita de 66,99',
        'Sessenta e seis',
        'Sessenta e seis e sessenta',
      ]);
      expect(await descriptions('q=66,6')).toEqual(['Sessenta e seis e sessenta']);
      expect(await descriptions('q=66,60')).toEqual(['Sessenta e seis e sessenta']);
    });

    it('acha a transferência pela descrição', async () => {
      await transfer('Para a reserva', 10000, checkingId, reserveId);
      await entry('Mercado', -1000);

      expect(await descriptions('q=reserva')).toEqual(['Para a reserva']);
    });
  });

  it('filtra por período personalizado', async () => {
    await entry('Dia 5', -100, { date: '2026-11-05' });
    await entry('Dia 15', -100, { date: '2026-11-15' });

    const { body } = await get<PageJson>('/transactions?from=2026-11-10&to=2026-11-20');

    expect(body.items.map((item) => item.description)).toEqual(['Dia 15']);
  });

  describe('conta', () => {
    it('traz as transações das contas e a transferência pela origem ou pelo destino', async () => {
      await entry('Na corrente', -100);
      await entry('Na carteira', -200, { accountId: walletId });
      await transfer('Corrente para reserva', 5000, checkingId, reserveId);
      await transfer('Carteira para corrente', 3000, walletId, checkingId);

      expect(await descriptions(`accounts=${reserveId}`)).toEqual(['Corrente para reserva']);
      expect(await descriptions(`accounts=${walletId}`)).toEqual([
        'Carteira para corrente',
        'Na carteira',
      ]);
      expect(await descriptions(`accounts=${reserveId},${walletId}`)).toEqual([
        'Carteira para corrente',
        'Corrente para reserva',
        'Na carteira',
      ]);
    });
  });

  describe('categoria', () => {
    it('inclui as subcategorias da categoria e deixa a transferência de fora', async () => {
      await entry('Cinema', -3000, { categoryId: leisureId });
      await entry('Show', -20000, { categoryId: showsId });
      await entry('Mercado', -10000, { categoryId: foodId });
      await transfer('Para a reserva', 5000, checkingId, reserveId);

      expect(await descriptions(`categories=${leisureId}`)).toEqual(['Cinema', 'Show']);
      expect(await descriptions(`categories=${showsId}`)).toEqual(['Show']);
      expect(await descriptions(`categories=${showsId},${foodId}`)).toEqual(['Mercado', 'Show']);
    });
  });

  it('filtra por tipo', async () => {
    await entry('Despesa', -100);
    await entry('Receita', 100);
    await transfer('Transferência', 100, checkingId, reserveId);

    expect(await descriptions('types=INCOME')).toEqual(['Receita']);
    expect(await descriptions('types=EXPENSE,TRANSFER')).toEqual(['Despesa', 'Transferência']);
  });

  it('filtra pela faixa de valor sem sinal, com os limites inclusos', async () => {
    await entry('49,99', -4999);
    await entry('50,00', -5000);
    await entry('Receita 120', 12000);
    await entry('200,00', -20000);
    await entry('200,01', -20001);
    await transfer('Transferência 100', 10000, checkingId, reserveId);

    expect(await descriptions('min=5000&max=20000')).toEqual([
      '200,00',
      '50,00',
      'Receita 120',
      'Transferência 100',
    ]);
    expect(await descriptions('min=20000')).toEqual(['200,00', '200,01']);
    expect(await descriptions('max=4999')).toEqual(['49,99']);
  });

  it('combina os filtros e a busca como interseção', async () => {
    await entry('Mercado bairro', -5000, { categoryId: foodId, accountId: walletId });
    await entry('Mercado centro', -5000, { categoryId: foodId });
    await entry('Mercado caro', -50000, { categoryId: foodId, accountId: walletId });
    await entry('Cinema', -5000, { accountId: walletId });

    expect(
      await descriptions(`q=mercado&accounts=${walletId}&categories=${foodId}&max=10000`),
    ).toEqual(['Mercado bairro']);
  });

  it('o resumo e o total do dia acompanham os filtros', async () => {
    await entry('Mercado', -5000, { categoryId: foodId, date: '2026-11-10' });
    await entry('Cinema', -3000, { date: '2026-11-10' });
    await entry('Mercado de novo', -2000, { categoryId: foodId, date: '2026-11-11' });
    await entry('Salário', 500000, { date: '2026-11-05' });
    await transfer('Para a reserva', 10000, checkingId, reserveId);

    const filtered = await summary(`categories=${foodId}`);
    expect(filtered.body).toEqual({
      income: 0,
      expense: 7000,
      incomeCount: 0,
      expenseCount: 2,
      transferCount: 0,
      days: [
        { date: '2026-11-11', total: -2000 },
        { date: '2026-11-10', total: -5000 },
      ],
    });

    const transfers = await summary(`accounts=${reserveId}`);
    expect(transfers.body).toMatchObject({ income: 0, expense: 0, transferCount: 1 });
    expect(transfers.body.days).toEqual([{ date: '2026-11-12', total: null }]);
  });

  it('pagina o resultado filtrado de 50 em 50', async () => {
    await prisma.transaction.createMany({
      data: Array.from({ length: 55 }, (_, index) => ({
        userId,
        accountId: checkingId,
        categoryId: foodId,
        type: 'EXPENSE' as const,
        amount: -100,
        date: toDbDate('2026-11-10'),
        description: `Mercado ${index}`,
      })),
    });
    await entry('Cinema', -100);

    const first = await get<PageJson>(`/transactions?${NOVEMBER}&q=mercado`);
    const second = await get<PageJson>(`/transactions?${NOVEMBER}&q=mercado&offset=50`);

    expect(first.body.items).toHaveLength(50);
    expect(first.body.nextOffset).toBe(50);
    expect(second.body.items).toHaveLength(5);
    expect(second.body.nextOffset).toBeNull();
  });

  describe('lote de importação', () => {
    async function batchWith(ownerId: string, accountId: string) {
      return prisma.importBatch.create({
        data: {
          userId: ownerId,
          accountId,
          fileName: 'extrato.csv',
          transactionCount: 1,
          balanceAdjustment: 0,
        },
      });
    }

    it('traz só as transações do lote, na lista e no resumo', async () => {
      const batch = await batchWith(userId, checkingId);
      const imported = await entry('Importada', -300);
      await prisma.transaction.update({
        where: { id: imported.id },
        data: { importBatchId: batch.id },
      });
      await entry('Lançada à mão', -100);

      expect(await descriptions(`importBatch=${batch.id}`)).toEqual(['Importada']);
      const { body } = await summary(`importBatch=${batch.id}`);
      expect(body).toMatchObject({ expense: 300, expenseCount: 1, incomeCount: 0 });
    });

    it('com o lote de outro usuário, não traz nada', async () => {
      const otherAccount = await createAccount(otherUserId, 'Conta dela');
      const batch = await batchWith(otherUserId, otherAccount.id);
      await entry('Mercado meu', -100);

      expect(await descriptions(`importBatch=${batch.id}`)).toEqual([]);
      const { body } = await summary(`importBatch=${batch.id}`);
      expect(body).toMatchObject({ expense: 0, expenseCount: 0 });
    });
  });

  describe('dados do usuário', () => {
    it('ignora conta e categoria de outro usuário e nunca mostra dado dele', async () => {
      const otherAccount = await createAccount(otherUserId, 'Conta dela');
      const otherCategory = await createCategory(otherUserId, 'Lazer dela', 'EXPENSE');
      await prisma.transaction.create({
        data: {
          userId: otherUserId,
          accountId: otherAccount.id,
          categoryId: otherCategory.id,
          type: 'EXPENSE',
          amount: -100,
          date: toDbDate('2026-11-10'),
          description: 'Mercado dela',
        },
      });
      await entry('Mercado meu', -100);

      expect(await descriptions(`accounts=${otherAccount.id}`)).toEqual(['Mercado meu']);
      expect(await descriptions(`categories=${otherCategory.id}`)).toEqual(['Mercado meu']);
      expect(await descriptions('q=mercado')).toEqual(['Mercado meu']);

      const { body } = await summary(`accounts=${otherAccount.id}&q=mercado`);
      expect(body).toMatchObject({ expense: 100, expenseCount: 1 });
    });
  });

  it.each([
    ['conta malformada', 'accounts=abc', TRANSACTION_MESSAGES.filtersInvalid],
    ['tipo desconhecido', 'types=LOAN', TRANSACTION_MESSAGES.filtersInvalid],
    ['lote malformado', 'importBatch=abc', TRANSACTION_MESSAGES.filtersInvalid],
    ['faixa invertida', 'min=200&max=100', TRANSACTION_MESSAGES.amountRangeInvalid],
  ])('responde 400 com %s', async (_, query, message) => {
    const list = await get<{ message: string }>(`/transactions?${NOVEMBER}&${query}`);
    const totals = await summary(query);

    expect(list).toEqual({ status: 400, body: { message } });
    expect(totals.status).toBe(400);
  });
});
