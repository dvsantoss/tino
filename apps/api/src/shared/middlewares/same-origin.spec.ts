import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { errorHandler } from '@shared/middlewares/error-handler.js';
import { FORBIDDEN_ORIGIN_MESSAGE, sameOrigin } from '@shared/middlewares/same-origin.js';

const WEB_URL = 'http://localhost:3000';

describe('sameOrigin', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use(sameOrigin(WEB_URL));
    app.all('/resource', (_req, res) => {
      res.status(204).end();
    });
    app.use(errorHandler);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  function send(method: string, origin?: string) {
    return fetch(`${baseUrl}/resource`, { method, headers: origin ? { origin } : {} });
  }

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'recusa %s de outra origem com 403',
    async (method) => {
      const response = await send(method, 'https://site-malicioso.com');

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ message: FORBIDDEN_ORIGIN_MESSAGE });
    },
  );

  it('aceita escrita vinda do web', async () => {
    expect((await send('POST', WEB_URL)).status).toBe(204);
  });

  it('deixa passar GET de outra origem e pedido sem Origin', async () => {
    expect((await send('GET', 'https://site-malicioso.com')).status).toBe(204);
    expect((await send('POST')).status).toBe(204);
  });
});
