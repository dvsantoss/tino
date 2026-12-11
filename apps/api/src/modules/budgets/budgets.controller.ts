import type { Request, Response } from 'express';

import type {
  CopyBudgetsInput,
  MonthQuery,
  MonthsSummaryQuery,
  SaveBudgetsInput,
} from '@modules/budgets/budgets.schema.js';
import { getBudgetProgress } from '@modules/budgets/budgets.progress.js';
import {
  copyBudgets,
  getMonthBudgets,
  getMonthsSummary,
  replaceBudgets,
} from '@modules/budgets/budgets.service.js';

// Corpo e query chegam validados pelo validate da rota
export async function getBudgets(req: Request, res: Response) {
  const { month } = req.query as unknown as MonthQuery;
  res.status(200).json(await getMonthBudgets(req.userId, month));
}

export async function getBudgetMonths(req: Request, res: Response) {
  const { from, count } = req.query as unknown as MonthsSummaryQuery;
  res.status(200).json(await getMonthsSummary(req.userId, from, count));
}

export async function getBudgetProgressOfMonth(req: Request, res: Response) {
  const { month } = req.query as unknown as MonthQuery;
  res.status(200).json(await getBudgetProgress(req.userId, month));
}

export async function putBudgets(req: Request<object, unknown, SaveBudgetsInput>, res: Response) {
  res.status(200).json({ months: await replaceBudgets(req.userId, req.body.months) });
}

export async function postBudgetsCopy(
  req: Request<object, unknown, CopyBudgetsInput>,
  res: Response,
) {
  res.status(200).json(await copyBudgets(req.userId, req.body));
}
