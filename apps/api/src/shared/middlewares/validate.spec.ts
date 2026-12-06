import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { errorHandler } from '@shared/middlewares/error-handler.js';
import { validate } from '@shared/middlewares/validate.js';

const body = z.object({ name: z.string().trim().min(1, 'Informe o nome.') });
const params = z.object({ id: z.uuid('Não encontrado.') });
const query = z.object({ page: z.coerce.number('Página inválida.').int('Página inválida.') });

describe('validate', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    app.post('/items/:id', validate({ body, params }), (req, res) => {
      res.json({ body: req.body as unknown, params: req.params });
    });
    app.get('/items', validate({ query }), (req, res) => {
      res.json({ query: req.query });
    });
    app.use(errorHandler);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  function post(id: string, payload?: unknown) {
    return fetch(`${baseUrl}/items/${id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
  }

  it('troca corpo e parâmetros pelo valor validado', async () => {
    const id = crypto.randomUUID();

    const response = await post(id, { name: '  Carteira ', extra: true });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ body: { name: 'Carteira' }, params: { id } });
  });

  it('responde 400 com a primeira mensagem quando o corpo é inválido', async () => {
    const response = await post(crypto.randomUUID(), { name: ' ' });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'Informe o nome.' });
  });

  it('trata corpo ausente como objeto vazio', async () => {
    const response = await post(crypto.randomUUID());

    expect(response.status).toBe(400);
  });

  it('responde 404 quando o parâmetro é inválido, antes de olhar o corpo', async () => {
    const response = await post('abc', { name: ' ' });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: 'Não encontrado.' });
  });

  it('troca a query pelo valor validado e convertido', async () => {
    const response = await fetch(`${baseUrl}/items?page=2&extra=1`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ query: { page: 2 } });
  });

  it('responde 400 com a primeira mensagem quando a query é inválida', async () => {
    const response = await fetch(`${baseUrl}/items?page=abc`);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'Página inválida.' });
  });
});
