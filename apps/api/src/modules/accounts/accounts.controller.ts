import type { Request, Response } from 'express';

import type {
  AccountParams,
  CreateAccountInput,
  UpdateAccountInput,
} from '@modules/accounts/accounts.schema.js';
import { getNetWorthHistory } from '@modules/accounts/accounts.net-worth.js';
import {
  createAccount,
  deleteAccount,
  listAccounts,
  updateAccount,
} from '@modules/accounts/accounts.service.js';

// Corpo e parâmetros chegam validados pelo validate da rota
type AccountRequest<Body = unknown> = Request<AccountParams, unknown, Body>;

export async function getAccounts(req: Request, res: Response) {
  res.status(200).json(await listAccounts(req.userId));
}

export async function getAccountsNetWorthHistory(req: Request, res: Response) {
  res.status(200).json({ points: await getNetWorthHistory(req.userId) });
}

export async function postAccount(
  req: Request<object, unknown, CreateAccountInput>,
  res: Response,
) {
  res.status(201).json(await createAccount(req.userId, req.body));
}

export async function patchAccount(req: AccountRequest<UpdateAccountInput>, res: Response) {
  res.status(200).json(await updateAccount(req.userId, req.params.id, req.body));
}

export async function removeAccount(req: AccountRequest, res: Response) {
  await deleteAccount(req.userId, req.params.id);
  res.status(204).end();
}
