import type { RequestHandler } from 'express';

import { authGuard } from '@shared/middlewares/auth-guard.js';
import { loadUser } from '@shared/middlewares/load-user.js';

// Primeiro handler de toda rota de dados; o route-coverage.spec.ts confere
export const authenticate: RequestHandler[] = [authGuard, loadUser];
