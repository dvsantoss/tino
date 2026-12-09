import { Router } from 'express';

import {
  getTransactionById,
  getTransactions,
  getTransactionsSummary,
  postTransaction,
  putTransaction,
  removeTransaction,
} from '@modules/transactions/transactions.controller.js';
import {
  createTransactionSchema,
  listTransactionsSchema,
  statementFiltersSchema,
  transactionParamsSchema,
  updateTransactionSchema,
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

transactionsRouter.get(
  '/transactions/:id',
  validate({ params: transactionParamsSchema }),
  getTransactionById,
);

transactionsRouter.put(
  '/transactions/:id',
  validate({ params: transactionParamsSchema, body: updateTransactionSchema }),
  putTransaction,
);

transactionsRouter.delete(
  '/transactions/:id',
  validate({ params: transactionParamsSchema }),
  removeTransaction,
);
