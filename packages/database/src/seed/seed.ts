import {
  addMonths,
  daysInMonth,
  monthPeriod,
  tagKey,
  makeIsoDate,
  parseIsoDate,
  toDbDate,
  today as appToday,
} from '@repo/shared';

import { createDefaultCategories } from '../categories/default-categories.js';
import type { DatabaseClient } from '../client.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  ACCOUNTS,
  BUDGETS,
  FUTURE_EXPENSES,
  SEED_EXTRA_INCOME_CATEGORIES,
  SEED_SUBCATEGORIES,
  SEED_TAGS,
  type AccountKey,
} from './fixtures.js';
import { buildMonths } from './history.js';

export type SeedUser = { name: string; email: string; passwordHash: string };

export type SeedOptions = { user: SeedUser; today?: Date };

/** Apaga e recria o usuário de exemplo com 12 meses de dados. Não toca em outros usuários. */
export async function seed(
  prisma: DatabaseClient,
  { user: seedUser, today = new Date() }: SeedOptions,
) {
  const todayIso = appToday(today);
  const current = parseIsoDate(todayIso);
  const months = buildMonths(current);

  return prisma.$transaction(
    async (tx) => {
      await tx.user.deleteMany({ where: { email: seedUser.email } });
      const user = await tx.user.create({ data: seedUser });
      const userId = user.id;

      await createDefaultCategories(tx, userId);
      const defaults = await tx.category.findMany({ where: { userId } });
      const categoryIds = new Map(defaults.map((c) => [c.name, c.id]));
      const colorByName = new Map(defaults.map((c) => [c.name, c.color]));
      for (const { parent, names } of SEED_SUBCATEGORIES) {
        for (const name of names) {
          const sub = await tx.category.create({
            data: {
              userId,
              parentId: categoryIds.get(parent),
              name,
              type: 'EXPENSE',
              color: colorByName.get(parent)!,
            },
          });
          categoryIds.set(name, sub.id);
        }
      }
      for (const income of SEED_EXTRA_INCOME_CATEGORIES) {
        const created = await tx.category.create({
          data: { userId, name: income.name, type: 'INCOME', color: income.color },
        });
        categoryIds.set(income.name, created.id);
      }
      const categoryId = (name: string) => {
        const id = categoryIds.get(name);
        if (!id) throw new Error(`Categoria desconhecida no seed: ${name}`);
        return id;
      };

      // Contas nascem com saldo inicial 0; o valor certo é calculado no fim
      const accountIds = {} as Record<AccountKey, string>;
      for (const [key, account] of Object.entries(ACCOUNTS) as [
        AccountKey,
        (typeof ACCOUNTS)[AccountKey],
      ][]) {
        const created = await tx.account.create({
          data: { userId, name: account.name, type: account.type },
        });
        accountIds[key] = created.id;
      }

      const rows: Prisma.TransactionCreateManyInput[] = [];
      for (const { year, month, expenses, incomes, transfers } of months) {
        const date = (day: number) => toDbDate(makeIsoDate(year, month, day));
        for (const e of expenses) {
          rows.push({
            userId,
            accountId: accountIds[e.account],
            categoryId: categoryId(e.category),
            type: 'EXPENSE',
            amount: -e.amount,
            date: date(e.day),
            description: e.description,
            note: e.note ?? null,
          });
        }
        for (const i of incomes) {
          rows.push({
            userId,
            accountId: accountIds[i.account],
            categoryId: categoryId(i.category),
            type: 'INCOME',
            amount: i.amount,
            date: date(i.day),
            description: i.description,
            note: i.note ?? null,
          });
        }
        for (const t of transfers) {
          if (t.amount === 0) continue;
          const transferId = crypto.randomUUID();
          const base = {
            userId,
            type: 'TRANSFER' as const,
            date: date(t.day),
            description: t.description,
            note: t.note ?? null,
            transferId,
          };
          rows.push({ ...base, accountId: accountIds[t.from], amount: -t.amount });
          rows.push({ ...base, accountId: accountIds[t.to], amount: t.amount });
        }
      }
      // O histórico vai até hoje; o futuro vem só de FUTURE_EXPENSES
      const lastDay = toDbDate(todayIso).getTime();
      await tx.transaction.createMany({
        data: rows.filter((r) => new Date(r.date).getTime() <= lastDay),
      });

      // Saldo inicial = saldo final das telas − soma das transações planejadas da conta, cortadas ou não
      for (const [key, account] of Object.entries(ACCOUNTS) as [
        AccountKey,
        (typeof ACCOUNTS)[AccountKey],
      ][]) {
        const sum = rows
          .filter((r) => r.accountId === accountIds[key])
          .reduce((total, r) => total + r.amount, 0);
        await tx.account.update({
          where: { id: accountIds[key] },
          data: { initialBalance: account.finalBalance - sum },
        });
      }

      // Fora do saldo inicial acima: o saldo de hoje ignora o que vem depois
      const futureRows = FUTURE_EXPENSES.flatMap((e) => {
        const { year, month } = parseIsoDate(addMonths(todayIso, e.monthOffset));
        const day = e.day === 'last' ? daysInMonth(year, month) : e.day;
        const date = makeIsoDate(year, month, day);
        if (date <= todayIso) return [];
        return [
          {
            userId,
            accountId: accountIds[e.account],
            categoryId: categoryId(e.category),
            type: 'EXPENSE' as const,
            amount: -e.amount,
            date: toDbDate(date),
            description: e.description,
          },
        ];
      });
      await tx.transaction.createMany({ data: futureRows });

      // As duas pontas da transferência têm a mesma descrição e levam a tag juntas
      const month = monthPeriod(todayIso);
      for (const { name, descriptions } of SEED_TAGS) {
        const tag = await tx.tag.create({ data: { userId, name, key: tagKey(name) } });
        const tagged = await tx.transaction.findMany({
          where: {
            userId,
            description: { in: descriptions },
            date: { gte: toDbDate(month.start), lte: toDbDate(todayIso) },
          },
          select: { id: true },
        });
        await tx.transactionTag.createMany({
          data: tagged.map(({ id }) => ({ transactionId: id, tagId: tag.id })),
        });
      }

      // Cada mês tem os próprios orçamentos; os do design se repetem nos 12 meses
      await tx.budget.createMany({
        data: months.flatMap(({ year, month }) =>
          Object.entries(BUDGETS).map(([name, amount]) => ({
            userId,
            categoryId: categoryId(name),
            month: toDbDate(makeIsoDate(year, month, 1)),
            amount,
          })),
        ),
      });

      return { userId, transactions: await tx.transaction.count({ where: { userId } }) };
    },
    { timeout: 30_000 },
  );
}
