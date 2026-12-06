import { Router } from 'express';

import { getHealth } from '@modules/health/health.controller.js';

export const healthRouter = Router();

healthRouter.get('/health', getHealth);
