import type { RequestHandler } from 'express';

import { prisma } from '@shared/database/prisma.js';
import { rejectSessionCookie, SESSION_MESSAGES } from '@shared/middlewares/auth-guard.js';

// Relê o usuário a cada requisição: conta apagada perde o acesso na hora, sem esperar o token expirar
export const loadUser: RequestHandler = async (req, res, next) => {
  const user = await prisma.user.findUnique({
    where: { id: req.session.sub },
    select: { id: true },
  });
  if (!user) rejectSessionCookie(res, SESSION_MESSAGES.invalid);

  req.userId = user.id;
  next();
};
