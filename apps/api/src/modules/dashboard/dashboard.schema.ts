import { BUDGET_MESSAGES, isMonthKey, TRANSACTION_MESSAGES } from '@repo/shared';
import { z } from 'zod';

const { filtersInvalid } = TRANSACTION_MESSAGES;

// Contas separadas por vírgula, sem repetidas; lista vazia é o mesmo que nenhum filtro
const accountList = z
  .string(filtersInvalid)
  .transform((text) => [...new Set(text.split(',').map((part) => part.trim()))].filter(Boolean))
  .pipe(z.array(z.uuid(filtersInvalid)))
  .optional()
  .transform((list) => (list?.length ? list : undefined));

export const overviewQuerySchema = z.object({
  month: z
    .string({ error: BUDGET_MESSAGES.monthInvalid })
    .refine(isMonthKey, BUDGET_MESSAGES.monthInvalid),
  accounts: accountList,
});

export type OverviewQuery = z.infer<typeof overviewQuerySchema>;
