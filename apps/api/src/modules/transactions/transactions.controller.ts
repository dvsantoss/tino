import type { Request, Response } from 'express';

import type { CreateTransactionInput } from '@modules/transactions/transactions.schema.js';
import { createTransaction } from '@modules/transactions/transactions.service.js';

// O corpo chega validado pelo validate da rota
export async function postTransaction(
  req: Request<object, unknown, CreateTransactionInput>,
  res: Response,
) {
  res.status(201).json(await createTransaction(req.userId, req.body));
}
