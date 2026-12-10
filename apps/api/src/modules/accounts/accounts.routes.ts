import { Router } from 'express';

import {
  getAccounts,
  getAccountsNetWorthHistory,
  patchAccount,
  postAccount,
  removeAccount,
} from '@modules/accounts/accounts.controller.js';
import {
  accountParamsSchema,
  createAccountSchema,
  updateAccountSchema,
} from '@modules/accounts/accounts.schema.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const accountsRouter = Router();

accountsRouter.get('/accounts', authenticate, getAccounts);
accountsRouter.get('/accounts/net-worth-history', authenticate, getAccountsNetWorthHistory);
accountsRouter.post(
  '/accounts',
  authenticate,
  validate({ body: createAccountSchema }),
  postAccount,
);
accountsRouter.patch(
  '/accounts/:id',
  authenticate,
  validate({ params: accountParamsSchema, body: updateAccountSchema }),
  patchAccount,
);
accountsRouter.delete(
  '/accounts/:id',
  authenticate,
  validate({ params: accountParamsSchema }),
  removeAccount,
);
