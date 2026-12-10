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
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const transactionsRouter = Router();

transactionsRouter.get(
  '/transactions',
  authenticate,
  validate({ query: listTransactionsSchema }),
  getTransactions,
);

// Antes de qualquer /transactions/:id, para "summary" não ser lido como id
transactionsRouter.get(
  '/transactions/summary',
  authenticate,
  validate({ query: statementFiltersSchema }),
  getTransactionsSummary,
);

transactionsRouter.post(
  '/transactions',
  authenticate,
  validate({ body: createTransactionSchema }),
  postTransaction,
);

transactionsRouter.get(
  '/transactions/:id',
  authenticate,
  validate({ params: transactionParamsSchema }),
  getTransactionById,
);

transactionsRouter.put(
  '/transactions/:id',
  authenticate,
  validate({ params: transactionParamsSchema, body: updateTransactionSchema }),
  putTransaction,
);

transactionsRouter.delete(
  '/transactions/:id',
  authenticate,
  validate({ params: transactionParamsSchema }),
  removeTransaction,
);
