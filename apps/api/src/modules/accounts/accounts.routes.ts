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
import { validate } from '@shared/middlewares/validate.js';

export const accountsRouter = Router();

accountsRouter.get('/accounts', getAccounts);
accountsRouter.get('/accounts/net-worth-history', getAccountsNetWorthHistory);
accountsRouter.post('/accounts', validate({ body: createAccountSchema }), postAccount);
accountsRouter.patch(
  '/accounts/:id',
  validate({ params: accountParamsSchema, body: updateAccountSchema }),
  patchAccount,
);
accountsRouter.delete('/accounts/:id', validate({ params: accountParamsSchema }), removeAccount);
