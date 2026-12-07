import { Router } from 'express';

import {
  getTransactions,
  getTransactionsSummary,
  postTransaction,
} from '@modules/transactions/transactions.controller.js';
import {
  createTransactionSchema,
  listTransactionsSchema,
  statementFiltersSchema,
} from '@modules/transactions/transactions.schema.js';
import { validate } from '@shared/middlewares/validate.js';

export const transactionsRouter = Router();

transactionsRouter.get(
  '/transactions',
  validate({ query: listTransactionsSchema }),
  getTransactions,
);

// Antes de qualquer /transactions/:id, para "summary" não ser lido como id
transactionsRouter.get(
  '/transactions/summary',
  validate({ query: statementFiltersSchema }),
  getTransactionsSummary,
);

transactionsRouter.post(
  '/transactions',
  validate({ body: createTransactionSchema }),
  postTransaction,
);
