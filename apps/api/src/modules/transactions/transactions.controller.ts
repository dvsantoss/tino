import type { Request, Response } from 'express';

import type {
  CreateTransactionInput,
  ListTransactionsInput,
  StatementFiltersInput,
} from '@modules/transactions/transactions.schema.js';
import {
  createTransaction,
  listTransactions,
  summarizeTransactions,
} from '@modules/transactions/transactions.service.js';

// O corpo chega validado pelo validate da rota
export async function postTransaction(
  req: Request<object, unknown, CreateTransactionInput>,
  res: Response,
) {
  res.status(201).json(await createTransaction(req.userId, req.body));
}

// A query chega validada e convertida pelo validate da rota
export async function getTransactions(req: Request, res: Response) {
  res.json(await listTransactions(req.userId, req.query as unknown as ListTransactionsInput));
}

export async function getTransactionsSummary(req: Request, res: Response) {
  res.json(await summarizeTransactions(req.userId, req.query as unknown as StatementFiltersInput));
}
