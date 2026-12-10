import type { Request, Response } from 'express';

import { SESSION_COOKIE, sessionCookieOptions } from '@modules/auth/auth.cookie.js';
import type { RegisterInput } from '@modules/auth/auth.schema.js';
import { register } from '@modules/auth/auth.service.js';

// O token vai só no cookie HttpOnly, nunca no corpo da resposta
export async function postRegister(req: Request, res: Response) {
  const { token, user } = await register(req.body as RegisterInput);

  res.cookie(SESSION_COOKIE, token, sessionCookieOptions());
  res.status(201).json({ user });
}
