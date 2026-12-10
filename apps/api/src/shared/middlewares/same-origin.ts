import type { RequestHandler } from 'express';

import { env } from '@shared/config/env.js';
import { HttpError } from '@shared/errors/http-error.js';

export const FORBIDDEN_ORIGIN_MESSAGE = 'Origem não permitida';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// O navegador sempre manda Origin na escrita, e outro site não consegue forjá-lo
export function sameOrigin(webUrl: string = env.WEB_URL): RequestHandler {
  return (req, _res, next) => {
    const origin = req.headers.origin;
    if (UNSAFE_METHODS.has(req.method) && origin !== undefined && origin !== webUrl) {
      throw new HttpError(403, FORBIDDEN_ORIGIN_MESSAGE);
    }
    next();
  };
}
