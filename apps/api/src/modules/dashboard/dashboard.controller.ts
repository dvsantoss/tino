import type { Request, Response } from 'express';

import { getDashboardAccounts } from '@modules/dashboard/dashboard.accounts.js';
import { getDashboardDaily } from '@modules/dashboard/dashboard.daily.js';
import { getDashboardFlow } from '@modules/dashboard/dashboard.flow.js';
import { getDashboardOverview } from '@modules/dashboard/dashboard.overview.js';
import { getDashboardRecent } from '@modules/dashboard/dashboard.recent.js';
import type { OverviewQuery } from '@modules/dashboard/dashboard.schema.js';
import { getDashboardTrends } from '@modules/dashboard/dashboard.trends.js';

// A query chega validada pelo validate da rota
export async function getOverview(req: Request, res: Response) {
  const query = req.query as unknown as OverviewQuery;
  res.status(200).json(await getDashboardOverview(req.userId, query));
}

// Mesma query da visão geral: mês e contas
export async function getTrends(req: Request, res: Response) {
  const query = req.query as unknown as OverviewQuery;
  res.status(200).json(await getDashboardTrends(req.userId, query));
}

// Mesma query da visão geral: mês e contas
export async function getDaily(req: Request, res: Response) {
  const query = req.query as unknown as OverviewQuery;
  res.status(200).json(await getDashboardDaily(req.userId, query));
}

// Mesma query da visão geral: mês e contas
export async function getFlow(req: Request, res: Response) {
  const query = req.query as unknown as OverviewQuery;
  res.status(200).json(await getDashboardFlow(req.userId, query));
}

// Mesma query da visão geral: mês e contas
export async function getAccounts(req: Request, res: Response) {
  const query = req.query as unknown as OverviewQuery;
  res.status(200).json(await getDashboardAccounts(req.userId, query));
}

// Mesma query da visão geral: mês e contas
export async function getRecent(req: Request, res: Response) {
  const query = req.query as unknown as OverviewQuery;
  res.status(200).json(await getDashboardRecent(req.userId, query));
}
