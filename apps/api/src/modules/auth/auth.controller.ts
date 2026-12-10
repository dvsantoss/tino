import type { Request, Response } from 'express';

import { SESSION_COOKIE, sessionCookieOptions } from '@modules/auth/auth.cookie.js';
import type { LoginInput, RegisterInput } from '@modules/auth/auth.schema.js';
import { getSessionUser, login, logout, register } from '@modules/auth/auth.service.js';

// O token vai só no cookie HttpOnly, nunca no corpo da resposta
export async function postRegister(req: Request, res: Response) {
  const { token, user } = await register(req.body as RegisterInput);

  res.cookie(SESSION_COOKIE, token, sessionCookieOptions());
  res.status(201).json({ user });
}

export async function postLogin(req: Request, res: Response) {
  const { token, user } = await login(req.body as LoginInput, req.ip ?? 'unknown');

  res.cookie(SESSION_COOKIE, token, sessionCookieOptions());
  res.status(200).json({ user });
}

// O cookie já foi apagado pelo clearSessionCookie, antes da guarda
export async function postLogout(req: Request, res: Response) {
  await logout(req.session, req.ip ?? 'unknown');
  res.status(204).end();
}

export async function getMe(req: Request, res: Response) {
  res.status(200).json({ user: await getSessionUser(req.userId) });
}
