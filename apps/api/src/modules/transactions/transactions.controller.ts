import type { Request, Response } from 'express';

import type {
  CreateTransactionInput,
  ListTransactionsInput,
  StatementFiltersInput,
  TransactionParams,
  UpdateTransactionInput,
} from '@modules/transactions/transactions.schema.js';
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  summarizeTransactions,
  updateTransaction,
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

export async function getTransactionById(req: Request<TransactionParams>, res: Response) {
  res.json(await getTransaction(req.userId, req.params.id));
}

export async function putTransaction(
  req: Request<TransactionParams, unknown, UpdateTransactionInput>,
  res: Response,
) {
  res.json(await updateTransaction(req.userId, req.params.id, req.body));
}

export async function removeTransaction(req: Request<TransactionParams>, res: Response) {
  await deleteTransaction(req.userId, req.params.id);
  res.status(204).end();
}
