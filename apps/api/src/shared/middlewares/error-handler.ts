import type { ErrorRequestHandler } from 'express';

import { HttpError } from '@shared/errors/http-error.js';

const INTERNAL_ERROR_MESSAGE = 'Erro interno no servidor.';

// O Express só reconhece o handler de erro pelos 4 parâmetros, mesmo sem usar o next
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    if (error.status >= 500) console.error(error.message);
    res.status(error.status).json({ message: error.message });
    return;
  }

  console.error(error);
  res.status(500).json({ message: INTERNAL_ERROR_MESSAGE });
};
