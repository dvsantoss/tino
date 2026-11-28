import type { RequestHandler } from 'express';

import { prisma } from '@shared/database/prisma.js';
import { HttpError } from '@shared/errors/http-error.js';

// Usuário fixo no lugar da sessão; busca a cada requisição porque o seed recria o usuário com id novo
export function currentUser(email: string): RequestHandler {
  return async (req, _res, next) => {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });

    if (!user) {
      throw new HttpError(
        500,
        `Usuário de desenvolvimento ${email} não encontrado. Rode pnpm db:seed.`,
      );
    }

    req.userId = user.id;
    next();
  };
}
