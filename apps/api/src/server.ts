import express from 'express';

import { healthRouter } from '@modules/health/health.routes.js';

export function createServer() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());

  app.use(healthRouter);

  return app;
}
