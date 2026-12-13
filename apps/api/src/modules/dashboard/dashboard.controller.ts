import type { Request, Response } from 'express';

import { getDashboardOverview } from '@modules/dashboard/dashboard.overview.js';
import type { OverviewQuery } from '@modules/dashboard/dashboard.schema.js';

// A query chega validada pelo validate da rota
export async function getOverview(req: Request, res: Response) {
  const query = req.query as unknown as OverviewQuery;
  res.status(200).json(await getDashboardOverview(req.userId, query));
}
