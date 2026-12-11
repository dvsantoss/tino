import { Router } from 'express';

import {
  getBudgetMonths,
  getBudgetProgressOfMonth,
  getBudgets,
  postBudgetsCopy,
  putBudgets,
} from '@modules/budgets/budgets.controller.js';
import {
  copyBudgetsSchema,
  monthQuerySchema,
  monthsSummaryQuerySchema,
  saveBudgetsSchema,
} from '@modules/budgets/budgets.schema.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const budgetsRouter = Router();

budgetsRouter.get('/budgets', authenticate, validate({ query: monthQuerySchema }), getBudgets);
budgetsRouter.get(
  '/budgets/progress',
  authenticate,
  validate({ query: monthQuerySchema }),
  getBudgetProgressOfMonth,
);
budgetsRouter.get(
  '/budgets/months',
  authenticate,
  validate({ query: monthsSummaryQuerySchema }),
  getBudgetMonths,
);
budgetsRouter.put('/budgets', authenticate, validate({ body: saveBudgetsSchema }), putBudgets);
budgetsRouter.post(
  '/budgets/copy',
  authenticate,
  validate({ body: copyBudgetsSchema }),
  postBudgetsCopy,
);
