import {
  BUDGET_MESSAGES,
  fromDbDate,
  monthKeyToDate,
  shiftMonthKey,
  toDbDate,
  toMonthKey,
  type MonthKey,
} from '@repo/shared';

import type { CopyBudgetsInput, MonthBudgetsInput } from '@modules/budgets/budgets.schema.js';
import { prisma } from '@shared/database/prisma.js';
import { NotFoundError, ValidationError } from '@shared/errors/http-error.js';

export type BudgetItem = { categoryId: string; amount: number };
export type MonthBudgets = { month: MonthKey; budgets: BudgetItem[] };
export type MonthSummary = { month: MonthKey; total: number; categoryCount: number };
export type CopyResult = { copied: MonthKey[]; before: MonthBudgets[] };

// O prisma ou o tx de uma transação: os dois têm o mesmo `budget` e `category`
type Db = Pick<typeof prisma, 'budget' | 'category'>;

const toDbMonth = (month: MonthKey) => toDbDate(monthKeyToDate(month));
const fromDbMonth = (value: Date) => toMonthKey(fromDbDate(value));

export async function getMonthBudgets(userId: string, month: MonthKey): Promise<MonthBudgets> {
  const [result] = await readMonths(prisma, userId, [month]);
  return result!;
}

export async function getMonthsSummary(
  userId: string,
  from: MonthKey,
  count: number,
): Promise<MonthSummary[]> {
  const months = Array.from({ length: count }, (_, index) => shiftMonthKey(from, index));
  const groups = await prisma.budget.groupBy({
    by: ['month'],
    where: { userId, month: { gte: toDbMonth(months[0]!), lte: toDbMonth(months.at(-1)!) } },
    _sum: { amount: true },
    _count: { _all: true },
  });
  const byMonth = new Map(groups.map((group) => [fromDbMonth(group.month), group]));

  return months.map((month) => {
    const group = byMonth.get(month);
    return { month, total: group?._sum.amount ?? 0, categoryCount: group?._count._all ?? 0 };
  });
}

// Cada mês enviado fica exatamente com a lista recebida; categoria ausente fica sem orçamento
export async function replaceBudgets(
  userId: string,
  months: MonthBudgetsInput[],
): Promise<MonthBudgets[]> {
  const keys = months.map((item) => item.month);

  return prisma.$transaction(async (tx) => {
    await ensureBudgetableCategories(
      tx,
      userId,
      months.flatMap((item) => item.budgets.map((budget) => budget.categoryId)),
    );
    await writeMonths(tx, userId, months);
    return readMonths(tx, userId, keys);
  });
}

// Copia a origem inteira para os destinos; com replace falso, destino com orçamento fica como está
export async function copyBudgets(
  userId: string,
  { from, to, replace }: CopyBudgetsInput,
): Promise<CopyResult> {
  return prisma.$transaction(async (tx) => {
    const [source] = await readMonths(tx, userId, [from]);
    if (!source!.budgets.length) throw new ValidationError(BUDGET_MESSAGES.copySourceEmpty);

    const targets = await readMonths(tx, userId, [...to].sort());
    const before = targets.filter((target) => replace || target.budgets.length === 0);
    await writeMonths(
      tx,
      userId,
      before.map(({ month }) => ({ month, budgets: source!.budgets })),
    );

    return { copied: before.map(({ month }) => month), before };
  });
}

async function readMonths(db: Db, userId: string, months: MonthKey[]): Promise<MonthBudgets[]> {
  const rows = await db.budget.findMany({
    where: { userId, month: { in: months.map(toDbMonth) } },
    select: { month: true, categoryId: true, amount: true },
    orderBy: [{ amount: 'desc' }, { id: 'asc' }],
  });

  return months.map((month) => ({
    month,
    budgets: rows
      .filter((row) => fromDbMonth(row.month) === month)
      .map(({ categoryId, amount }) => ({ categoryId, amount })),
  }));
}

async function writeMonths(db: Db, userId: string, months: MonthBudgetsInput[]) {
  if (!months.length) return;
  await db.budget.deleteMany({
    where: { userId, month: { in: months.map((item) => toDbMonth(item.month)) } },
  });
  await db.budget.createMany({
    data: months.flatMap(({ month, budgets }) =>
      budgets.map(({ categoryId, amount }) => ({
        userId,
        categoryId,
        month: toDbMonth(month),
        amount,
      })),
    ),
  });
}

// Só categoria de despesa, de 1º nível e do usuário; a de outro usuário responde como inexistente
async function ensureBudgetableCategories(db: Db, userId: string, ids: string[]) {
  const unique = [...new Set(ids)];
  if (!unique.length) return;

  const categories = await db.category.findMany({
    where: { userId, id: { in: unique } },
    select: { type: true, parentId: true },
  });
  if (categories.length !== unique.length)
    throw new NotFoundError(BUDGET_MESSAGES.categoryNotFound);
  if (categories.some((category) => category.type !== 'EXPENSE'))
    throw new ValidationError(BUDGET_MESSAGES.categoryNotExpense);
  if (categories.some((category) => category.parentId))
    throw new ValidationError(BUDGET_MESSAGES.categoryIsSubcategory);
}
