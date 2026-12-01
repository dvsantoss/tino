import express from 'express';

import { accountsRouter } from '@modules/accounts/accounts.routes.js';
import { categoriesRouter } from '@modules/categories/categories.routes.js';
import { healthRouter } from '@modules/health/health.routes.js';
import { transactionsRouter } from '@modules/transactions/transactions.routes.js';
import { usersRouter } from '@modules/users/users.routes.js';
import { env } from '@shared/config/env.js';
import { currentUser } from '@shared/middlewares/current-user.js';
import { errorHandler } from '@shared/middlewares/error-handler.js';

type ServerOptions = {
  devUserEmail?: string;
};

export function createServer({ devUserEmail = env.DEV_USER_EMAIL }: ServerOptions = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());

  // Antes do usuário atual: responde mesmo sem banco ou sem seed
  app.use(healthRouter);

  app.use(currentUser(devUserEmail));
  app.use(usersRouter);
  app.use(accountsRouter);
  app.use(categoriesRouter);
  app.use(transactionsRouter);

  app.use(errorHandler);

  return app;
}
