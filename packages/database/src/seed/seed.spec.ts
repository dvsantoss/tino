import { addMonths, fromDbDate, makeIsoDate, PASSWORD_SALT_ROUNDS } from '@repo/shared';
import { compare, hash } from 'bcrypt';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestClient, uniqueEmail } from '../testing/test-client.js';
import { FOOD_BY_MONTH, LAST_SIX_MONTHS, MONTHLY_EXPENSE, MONTHLY_INCOME } from './fixtures.js';
import { seed } from './seed.js';

const prisma = createTestClient();
const TODAY = new Date('2026-11-24T12:00:00.000Z'); // 24/11/2026, como nas telas
const SEED_PASSWORD = 'Exemplo@123';
const SEED_USER = {
  name: 'Exemplo',
  email: uniqueEmail('seed'),
  passwordHash: await hash(SEED_PASSWORD, PASSWORD_SALT_ROUNDS),
};
const monthPrefix = (offset: number) => addMonths('2026-11-01', offset).slice(0, 7);

type Row = Awaited<ReturnType<typeof loadTransactions>>[number];
// rows: até hoje, o que as telas do design mostram; future: as despesas já lançadas depois de hoje
let all: Row[];
let rows: Row[];
let future: Row[];
let otherUserId: string;

async function loadTransactions() {
  return prisma.transaction.findMany({
    where: { user: { email: SEED_USER.email } },
    include: { account: true, category: { include: { parent: true } } },
  });
}

const inMonth = (offset: number) => (r: Row) => fromDbDate(r.date).startsWith(monthPrefix(offset));
const sum = (items: Row[]) => items.reduce((total, r) => total + r.amount, 0);
const expenses = (items: Row[]) => items.filter((r) => r.type === 'EXPENSE');
const summary = (items: Row[]) =>
  items
    .map((r) => `${fromDbDate(r.date)} ${r.type} ${r.category?.name} ${r.description} ${r.amount}`)
    .sort();
const topCategory = (r: Row) => r.category?.parent?.name ?? r.category?.name;

beforeAll(async () => {
  const other = await prisma.user.create({
    data: { name: 'Outro', email: uniqueEmail('other'), passwordHash: '!' },
  });
  otherUserId = other.id;
  await prisma.account.create({ data: { userId: otherUserId, name: 'Conta', type: 'CHECKING' } });

  await seed(prisma, { user: SEED_USER, today: TODAY });
  all = await loadTransactions();
  rows = all.filter((r) => fromDbDate(r.date) <= '2026-11-24');
  future = all.filter((r) => fromDbDate(r.date) > '2026-11-24');
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: otherUserId } });
  await prisma.user.deleteMany({ where: { email: SEED_USER.email } });
  await prisma.$disconnect();
});

describe('seed · usuário', () => {
  it('grava o usuário recebido, com o hash que confere com a senha', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: SEED_USER.email } });

    expect(user).toMatchObject({ name: 'Exemplo', passwordHash: SEED_USER.passwordHash });
    expect(await compare(SEED_PASSWORD, user.passwordHash)).toBe(true);
  });
});

describe('seed · categorias', () => {
  it('cria as categorias padrão e só o extra por cima', async () => {
    const categories = await prisma.category.findMany({
      where: { user: { email: SEED_USER.email } },
    });
    const top = categories.filter((c) => c.parentId === null).map((c) => c.name);

    expect(top.sort()).toEqual(
      [
        'Moradia',
        'Alimentação',
        'Transporte',
        'Lazer',
        'Saúde',
        'Assinaturas',
        'Outros',
        'Salário',
        'Freelas',
        'Reembolso',
        'Outras receitas',
      ].sort(),
    );
    expect(categories.filter((c) => c.parentId !== null)).toHaveLength(4);
  });
});

describe('seed · mês atual', () => {
  const current = () => rows.filter(inMonth(0));

  it('reproduz os saldos das contas e o patrimônio', async () => {
    const accounts = await prisma.account.findMany({ where: { user: { email: SEED_USER.email } } });
    const balance = Object.fromEntries(
      accounts.map((a) => [
        a.name,
        a.initialBalance + sum(rows.filter((r) => r.accountId === a.id)),
      ]),
    );

    expect(balance).toEqual({
      'Conta corrente': 624030,
      'Conta digital': 100000,
      'Reserva de emergência': 1085000,
      Carteira: 34025,
      'Cartão principal': -128490,
    });
    const values = Object.values(balance);
    expect(values.reduce((a, b) => a + b, 0)).toBe(1714565);
    expect(values.filter((v) => v > 0).reduce((a, b) => a + b, 0)).toBe(1843055);
  });

  it('tem receitas e despesas do mês iguais às telas', () => {
    expect(sum(current().filter((r) => r.type === 'INCOME'))).toBe(685000);
    expect(sum(expenses(current()))).toBe(-431240);
  });

  it('fecha total e quantidade por categoria e subcategoria', () => {
    const byCategory = (pick: (r: Row) => string | undefined) => {
      const result: Record<string, [number, number]> = {};
      for (const r of expenses(current())) {
        const key = pick(r) ?? '?';
        const [total, count] = result[key] ?? [0, 0];
        result[key] = [total - r.amount, count + 1];
      }
      return result;
    };

    expect(byCategory(topCategory)).toEqual({
      Moradia: [165000, 3],
      Alimentação: [102040, 19],
      Transporte: [48600, 9],
      Lazer: [41200, 4],
      Saúde: [29800, 3],
      Outros: [26000, 4],
      Assinaturas: [18600, 3],
    });
    const food = byCategory((r) =>
      r.category?.parent?.name === 'Alimentação' ? r.category.name : 'fora',
    );
    expect(food).toMatchObject({
      Mercado: [61230, 6],
      Restaurantes: [23870, 5],
      Delivery: [16940, 8],
    });
  });

  it('reproduz o gasto de cada dia (mapa de calor)', () => {
    const daily = [
      6490, 3250, 11800, 4580, 165000, 8990, 21040, 0, 5670, 18600, 7430, 14250, 3890, 26500, 0,
      9860, 5420, 29800, 12170, 17640, 52000, 6860,
    ];
    const byDay = daily.map(
      (_, i) =>
        // 0 - x em vez de -x: dia sem gasto daria -0, que o toEqual diferencia de 0
        0 -
        sum(
          expenses(current()).filter((r) =>
            fromDbDate(r.date).endsWith(`-${String(i + 1).padStart(2, '0')}`),
          ),
        ),
    );
    expect(byDay).toEqual(daily);
  });

  it('contém os lançamentos listados na tela de transações', () => {
    const listed: [number, string, string, number][] = [
      [22, 'Supermercado', 'Conta corrente', -6860],
      [21, 'Ingresso festival', 'Cartão principal', -38000],
      [21, 'Restaurante', 'Cartão principal', -11510],
      [21, 'Corrida por app', 'Cartão principal', -2490],
      [20, 'Delivery jantar', 'Cartão principal', -5840],
      [20, 'Padaria', 'Carteira', -1800],
      [19, 'Farmácia', 'Conta digital', -4630],
      [18, 'Consulta', 'Conta corrente', -20000],
      [16, 'Para reserva de emergência', 'Conta corrente', -150000],
      [15, 'Freela · landing page', 'Conta corrente', 105000],
      [14, 'Combustível', 'Cartão principal', -21040],
    ];
    for (const [day, description, account, amount] of listed) {
      const found = current().find(
        (r) =>
          fromDbDate(r.date) === makeIsoDate(2026, 11, day) &&
          r.description === description &&
          r.account.name === account &&
          r.amount === amount,
      );
      expect(found, `${day}/11 ${description}`).toBeDefined();
    }
  });

  it('tem a fatura aberta do cartão com 23 compras', () => {
    const card = expenses(current()).filter((r) => r.account.name === 'Cartão principal');
    expect(card).toHaveLength(23);
    expect(sum(card)).toBe(-128490);
  });

  it('tem os mesmos orçamentos em cada um dos 12 meses do histórico', async () => {
    const budgets = await prisma.budget.findMany({
      where: { user: { email: SEED_USER.email } },
      include: { category: true },
    });
    const months = Array.from({ length: 12 }, (_, i) => monthPrefix(i - 11));
    expect(new Set(budgets.map((b) => fromDbDate(b.month).slice(0, 7)))).toEqual(new Set(months));

    for (const month of months) {
      const inThisMonth = budgets.filter((b) => fromDbDate(b.month) === `${month}-01`);
      expect(Object.fromEntries(inThisMonth.map((b) => [b.category.name, b.amount]))).toEqual({
        Alimentação: 90000,
        Moradia: 170000,
        Assinaturas: 20000,
        Lazer: 50000,
        Transporte: 60000,
        Saúde: 40000,
      });
    }
  });
});

describe('seed · histórico de 12 meses', () => {
  it('tem receitas e despesas de cada mês iguais ao gráfico da visão geral', () => {
    const income = MONTHLY_INCOME.map((_, i) =>
      sum(rows.filter(inMonth(i - 11)).filter((r) => r.type === 'INCOME')),
    );
    const expense = MONTHLY_EXPENSE.map((_, i) => -sum(expenses(rows.filter(inMonth(i - 11)))));
    expect(income).toEqual(MONTHLY_INCOME);
    expect(expense).toEqual(MONTHLY_EXPENSE);
  });

  it('tem Alimentação mês a mês igual à tela de categorias', () => {
    const food = FOOD_BY_MONTH.map(
      (_, i) =>
        -sum(
          expenses(rows.filter(inMonth(i - 11))).filter((r) => topCategory(r) === 'Alimentação'),
        ),
    );
    expect(food).toEqual(FOOD_BY_MONTH);
  });

  it('tem as outras categorias dos 6 últimos meses iguais à tela de orçamentos', () => {
    for (const [category, series] of Object.entries(LAST_SIX_MONTHS)) {
      const totals = series.map(
        (_, i) =>
          -sum(expenses(rows.filter(inMonth(i - 5))).filter((r) => topCategory(r) === category)),
      );
      expect(totals, category).toEqual(series);
    }
  });

  it('varia os lançamentos dos meses passados e usa subcategorias', () => {
    const past = Array.from({ length: 11 }, (_, i) => expenses(rows.filter(inMonth(i - 11))));
    const descriptions = new Set(past.flat().map((r) => r.description));

    expect(past.every((month) => month.length >= 30)).toBe(true);
    expect(descriptions.size).toBeGreaterThanOrEqual(35);
    expect(
      past.filter((month) => month.some((r) => r.category?.name === 'Shows e eventos')),
    ).toHaveLength(4);
    expect(past.flat().every((r) => r.amount < 0)).toBe(true);
  });

  it('não tem saldo inicial negativo, e o cartão começa zerado', async () => {
    const accounts = await prisma.account.findMany({ where: { user: { email: SEED_USER.email } } });
    for (const a of accounts) {
      if (a.type === 'CREDIT_CARD') expect(a.initialBalance).toBe(0);
      else expect(a.initialBalance, a.name).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('seed · transferências', () => {
  it('liga as duas pontas pelo mesmo transferId, sem categoria e somando zero', () => {
    const transfers = rows.filter((r) => r.type === 'TRANSFER');
    const groups = new Map<string | null, Row[]>();
    for (const r of transfers) groups.set(r.transferId, [...(groups.get(r.transferId) ?? []), r]);

    expect(transfers.length).toBeGreaterThan(0);
    expect(transfers.every((r) => r.transferId && r.categoryId === null)).toBe(true);
    for (const pair of groups.values()) {
      expect(pair).toHaveLength(2);
      expect(sum(pair)).toBe(0);
    }
  });

  it('não entra em receitas nem despesas', () => {
    const reserve = rows.find(
      (r) => r.description === 'Para reserva de emergência' && inMonth(0)(r),
    );
    expect(reserve?.type).toBe('TRANSFER');
    expect(rows.filter((r) => r.transferId && r.type !== 'TRANSFER')).toHaveLength(0);
  });
});

describe('seed · tags', () => {
  it('põe cada tag em mais de uma categoria, e a viagem nas duas pontas de uma transferência', async () => {
    const tags = await prisma.tag.findMany({
      where: { user: { email: SEED_USER.email } },
      include: { transactions: { include: { transaction: { include: { category: true } } } } },
      orderBy: { key: 'asc' },
    });

    expect(tags.map((tag) => tag.name)).toEqual(['namorada', 'trabalho', 'viagem-recife']);
    for (const tag of tags) {
      const categories = new Set(
        tag.transactions.flatMap(({ transaction }) => transaction.category?.name ?? []),
      );
      expect(categories.size, tag.name).toBeGreaterThanOrEqual(2);
      expect(
        tag.transactions.every(({ transaction }) => inMonth(0)(transaction as Row)),
        tag.name,
      ).toBe(true);
    }

    const trip = tags.find((tag) => tag.name === 'viagem-recife')!;
    const legs = trip.transactions.filter(({ transaction }) => transaction.type === 'TRANSFER');
    expect(legs).toHaveLength(2);
    expect(legs[0]!.transaction.transferId).toBe(legs[1]!.transaction.transferId);
  });
});

describe('seed · rodar de novo', () => {
  it('recria os dados sem duplicar e sem mexer em outros usuários', async () => {
    const before = {
      tx: all.length,
      users: await prisma.user.count({ where: { email: SEED_USER.email } }),
    };

    await seed(prisma, { user: SEED_USER, today: TODAY });

    expect(await prisma.user.count({ where: { email: SEED_USER.email } })).toBe(before.users);
    expect(await loadTransactions()).toHaveLength(before.tx);
    expect(await prisma.account.count({ where: { userId: otherUserId } })).toBe(1);
  });
});

describe('seed · despesas futuras', () => {
  it('lança despesas no fim do mês atual e o aluguel do mês seguinte', () => {
    expect(summary(future)).toEqual([
      '2026-11-30 EXPENSE Moradia Internet -9990',
      '2026-11-30 EXPENSE Outros Presente de aniversário -15000',
      '2026-12-05 EXPENSE Moradia Aluguel -140000',
      '2026-12-05 EXPENSE Moradia Condomínio -18000',
      '2026-12-05 EXPENSE Moradia Conta de luz -7000',
    ]);
  });

  it('deixa fora a despesa do mês atual quando hoje é o último dia', async () => {
    await seed(prisma, { user: SEED_USER, today: new Date('2026-11-30T12:00:00.000Z') });
    const after = (await loadTransactions()).filter((r) => fromDbDate(r.date) > '2026-11-30');

    expect(after.map((r) => fromDbDate(r.date))).toEqual([
      '2026-12-05',
      '2026-12-05',
      '2026-12-05',
    ]);
  });
});

describe('seed · antes do fim do mês', () => {
  it('não cria histórico depois de hoje e mantém o cartão começando zerado', async () => {
    await seed(prisma, { user: SEED_USER, today: new Date('2026-11-10T12:00:00.000Z') });
    const cut = await loadTransactions();
    const accounts = await prisma.account.findMany({ where: { user: { email: SEED_USER.email } } });
    const afterToday = cut.filter((r) => fromDbDate(r.date) > '2026-11-10');

    expect(cut.length).toBeLessThan(all.length);
    expect(summary(afterToday)).toEqual(summary(future));
    expect(cut.some((r) => fromDbDate(r.date) === '2026-11-10')).toBe(true);
    expect(accounts.find((a) => a.type === 'CREDIT_CARD')?.initialBalance).toBe(0);
  });
});
