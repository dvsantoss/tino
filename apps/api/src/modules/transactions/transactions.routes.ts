import { Router } from 'express';

import { postTransaction } from '@modules/transactions/transactions.controller.js';
import { createTransactionSchema } from '@modules/transactions/transactions.schema.js';
import { validate } from '@shared/middlewares/validate.js';

export const transactionsRouter = Router();

transactionsRouter.post(
  '/transactions',
  validate({ body: createTransactionSchema }),
  postTransaction,
);
