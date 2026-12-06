import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

import { NotFoundError, ValidationError } from '@shared/errors/http-error.js';

type RequestSchemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

// Troca corpo, parâmetros e query pelo valor validado: texto sem espaços nas pontas, campos extras descartados
export function validate({ body, params, query }: RequestSchemas): RequestHandler {
  return (req, _res, next) => {
    if (params) {
      const result = params.safeParse(req.params);
      // Id malformado é um registro que não existe, como o de outro usuário
      if (!result.success) throw new NotFoundError(firstMessage(result.error));
      req.params = result.data as typeof req.params;
    }

    if (body) {
      const result = body.safeParse(req.body ?? {});
      if (!result.success) throw new ValidationError(firstMessage(result.error));
      req.body = result.data;
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) throw new ValidationError(firstMessage(result.error));
      // No Express 5, req.query é só getter: a atribuição direta seria ignorada
      Object.defineProperty(req, 'query', { value: result.data, enumerable: true });
    }

    next();
  };
}

function firstMessage(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? 'Dados inválidos.';
}
