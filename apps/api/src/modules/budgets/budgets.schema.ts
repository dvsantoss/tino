import {
  BUDGET_COPY_MONTHS,
  BUDGET_MESSAGES,
  isMonthKey,
  MAX_BUDGET_AMOUNT,
  shiftMonthKey,
} from '@repo/shared';
import { z } from 'zod';

const monthKey = z
  .string({ error: BUDGET_MESSAGES.monthInvalid })
  .refine(isMonthKey, BUDGET_MESSAGES.monthInvalid);

// Centavos positivos; "sem orçamento" é a categoria ausente da lista, nunca zero
const amount = z
  .number({
    error: (issue) =>
      issue.input === undefined ? BUDGET_MESSAGES.amountRequired : BUDGET_MESSAGES.amountInvalid,
  })
  .int(BUDGET_MESSAGES.amountInvalid)
  .min(1, BUDGET_MESSAGES.amountRequired)
  .max(MAX_BUDGET_AMOUNT, BUDGET_MESSAGES.amountTooLarge);

const budget = z.object({
  categoryId: z.uuid(BUDGET_MESSAGES.categoryNotFound),
  amount,
});

const isUnique = (values: string[]) => new Set(values).size === values.length;

const monthBudgets = z.object({
  month: monthKey,
  budgets: z
    .array(budget)
    .refine(
      (list) => isUnique(list.map((item) => item.categoryId)),
      BUDGET_MESSAGES.categoryRepeated,
    ),
});

const monthCount = z
  .array(monthBudgets)
  .min(1, BUDGET_MESSAGES.monthCountInvalid)
  .max(BUDGET_COPY_MONTHS, BUDGET_MESSAGES.monthCountInvalid);

// Cada mês enviado é substituído por inteiro; serve para salvar o formulário e para desfazer a cópia
export const saveBudgetsSchema = z.object({
  months: monthCount.refine(
    (list) => isUnique(list.map((item) => item.month)),
    BUDGET_MESSAGES.monthRepeated,
  ),
});

export const monthQuerySchema = z.object({ month: monthKey });

export const monthsSummaryQuerySchema = z.object({
  from: monthKey,
  count: z.coerce
    .number(BUDGET_MESSAGES.monthCountInvalid)
    .int(BUDGET_MESSAGES.monthCountInvalid)
    .min(1, BUDGET_MESSAGES.monthCountInvalid)
    .max(BUDGET_COPY_MONTHS, BUDGET_MESSAGES.monthCountInvalid),
});

// Destinos entre os 12 meses seguintes à origem ('YYYY-MM' compara certo como texto)
export const copyBudgetsSchema = z
  .object({
    from: monthKey,
    to: z
      .array(monthKey)
      .min(1, BUDGET_MESSAGES.copyTargetsRequired)
      .max(BUDGET_COPY_MONTHS, BUDGET_MESSAGES.monthCountInvalid)
      .refine(isUnique, BUDGET_MESSAGES.monthRepeated),
    replace: z.boolean().default(false),
  })
  .refine(
    ({ from, to }) => {
      const last = shiftMonthKey(from, BUDGET_COPY_MONTHS);
      return to.every((month) => month > from && month <= last);
    },
    { path: ['to'], message: BUDGET_MESSAGES.copyTargetOutOfRange },
  );

export type MonthBudgetsInput = z.infer<typeof monthBudgets>;
export type SaveBudgetsInput = z.infer<typeof saveBudgetsSchema>;
export type MonthQuery = z.infer<typeof monthQuerySchema>;
export type MonthsSummaryQuery = z.infer<typeof monthsSummaryQuerySchema>;
export type CopyBudgetsInput = z.infer<typeof copyBudgetsSchema>;
