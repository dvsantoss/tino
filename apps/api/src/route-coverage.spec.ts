import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { authGuard } from '@shared/middlewares/auth-guard.js';
import { loadUser } from '@shared/middlewares/load-user.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

import { createServer } from './server.js';

// Rotas sem sessão, de propósito; toda rota nova fora daqui precisa do authenticate
const PUBLIC_ROUTES = ['GET /health', 'POST /auth/register', 'POST /auth/login'];
// Só confere o token: o logout encerra a sessão mesmo de um usuário apagado
const SESSION_ONLY_ROUTES = ['POST /auth/logout'];

type Handler = { stack?: Layer[] };
type Layer = {
  handle: Handler;
  method?: string;
  route?: { path: string; methods: Record<string, boolean>; stack: Layer[] };
};

// Percorre a pilha do Express, entrando nos routers montados com app.use
function collectRoutes(stack: Layer[]): { key: string; handlers: Handler[] }[] {
  return stack.flatMap((layer) => {
    if (layer.route) {
      const { path, methods, stack: handlers } = layer.route;
      return Object.keys(methods).map((method) => ({
        key: `${method.toUpperCase()} ${path}`,
        handlers: handlers.filter((h) => !h.method || h.method === method).map((h) => h.handle),
      }));
    }
    return layer.handle.stack ? collectRoutes(layer.handle.stack) : [];
  });
}

const routes = collectRoutes(
  (createServer() as unknown as { router: { stack: Layer[] } }).router.stack,
);
const keys = routes.map((route) => route.key);
const protectedRoutes = routes.filter(
  (route) => !PUBLIC_ROUTES.includes(route.key) && !SESSION_ONLY_ROUTES.includes(route.key),
);

describe('cobertura de rotas', () => {
  it('acha as rotas do app', () => {
    expect(protectedRoutes.length).toBeGreaterThan(10);
  });

  it.each([...PUBLIC_ROUTES, ...SESSION_ONLY_ROUTES])('a exceção %s ainda existe', (key) => {
    expect(keys).toContain(key);
  });

  it.each(protectedRoutes.map((route) => [route.key, route.handlers] as const))(
    '%s começa pelo authenticate',
    (_key, handlers) => {
      expect(handlers.slice(0, 2)).toEqual([authGuard, loadUser]);
    },
  );

  it.each(SESSION_ONLY_ROUTES)('%s passa pelo authGuard', (key) => {
    expect(routes.find((route) => route.key === key)?.handlers).toContain(authGuard);
  });

  describe('sem sessão', () => {
    let server: TestServer;

    beforeAll(async () => {
      server = await startTestServer();
    });

    afterAll(async () => {
      await server.close();
    });

    it.each(protectedRoutes.map((route) => route.key))('%s responde 401', async (key) => {
      const [method = '', path = ''] = key.split(' ');
      const url = path.replace(/:\w+/g, crypto.randomUUID());

      const response = await fetch(`${server.baseUrl}${url}`, { method });

      expect(response.status).toBe(401);
    });
  });
});
