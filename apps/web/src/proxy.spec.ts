import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import { config, proxy } from '@/proxy';

const ORIGIN = 'http://localhost:3000';

function run(path: string, cookies: Record<string, string> = {}) {
  const request = new NextRequest(`${ORIGIN}${path}`);
  for (const [name, value] of Object.entries(cookies)) request.cookies.set(name, value);
  return proxy(request);
}

describe('proxy', () => {
  it('manda quem não tem cookie para o login, guardando a página e a busca', () => {
    const response = run('/transacoes?de=2026-11-01');

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      `${ORIGIN}/entrar?returnTo=%2Ftransacoes%3Fde%3D2026-11-01`,
    );
  });

  it('manda para o login sem returnTo quando a página é a Visão geral', () => {
    expect(run('/').headers.get('location')).toBe(`${ORIGIN}/entrar`);
  });

  it('deixa passar quem tem o cookie de sessão', () => {
    const response = run('/contas', { session: 'qualquer-token' });

    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it.each(['/', '/contas', '/transacoes', '/categorias', '/orcamentos', '/rota-que-nao-existe'])(
    'protege %s',
    (path) => {
      expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(true);
    },
  );

  it.each([
    '/entrar',
    '/criar-conta',
    '/api/auth/me',
    '/_next/static/chunk.js',
    '/favicon.ico',
    '/icon.svg',
    '/apple-icon.png',
    '/manifest.webmanifest',
    '/icons/icon-192.png',
  ])('não roda em %s', (path) => {
    expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(false);
  });
});
