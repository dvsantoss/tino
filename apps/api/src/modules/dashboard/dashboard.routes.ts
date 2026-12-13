import { Router } from 'express';

import { getDaily, getOverview, getTrends } from '@modules/dashboard/dashboard.controller.js';
import { overviewQuerySchema } from '@modules/dashboard/dashboard.schema.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const dashboardRouter = Router();

dashboardRouter.get(
  '/dashboard/overview',
  authenticate,
  validate({ query: overviewQuerySchema }),
  getOverview,
);

dashboardRouter.get(
  '/dashboard/trends',
  authenticate,
  validate({ query: overviewQuerySchema }),
  getTrends,
);

dashboardRouter.get(
  '/dashboard/daily',
  authenticate,
  validate({ query: overviewQuerySchema }),
  getDaily,
);
