import express from 'express';

import { accountsRouter } from '@modules/accounts/accounts.routes.js';
import { authRouter } from '@modules/auth/auth.routes.js';
import { budgetsRouter } from '@modules/budgets/budgets.routes.js';
import { categoriesRouter } from '@modules/categories/categories.routes.js';
import { dashboardRouter } from '@modules/dashboard/dashboard.routes.js';
import { healthRouter } from '@modules/health/health.routes.js';
import { importsRouter } from '@modules/imports/imports.routes.js';
import { tagsRouter } from '@modules/tags/tags.routes.js';
import { transactionsRouter } from '@modules/transactions/transactions.routes.js';
import { errorHandler } from '@shared/middlewares/error-handler.js';
import { sameOrigin } from '@shared/middlewares/same-origin.js';

// Cada rota declara o próprio authenticate; o route-coverage.spec.ts confere todas
export function createServer() {
  const app = express();

  app.disable('x-powered-by');
  // A API fica atrás do rewrite do Next: o req.ip passa a ser o do navegador
  app.set('trust proxy', 1);
  // 1.000 linhas de importação passam dos 100 kB padrão; o parser global pula o corpo já lido
  app.use('/imports', express.json({ limit: '2mb' }));
  app.use(express.json());
  app.use(sameOrigin());

  app.use(healthRouter);
  app.use(authRouter);
  app.use(accountsRouter);
  app.use(categoriesRouter);
  app.use(budgetsRouter);
  app.use(transactionsRouter);
  app.use(tagsRouter);
  app.use(importsRouter);
  app.use(dashboardRouter);

  app.use(errorHandler);

  return app;
}
