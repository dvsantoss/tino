// @vitest-environment jsdom
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { handleUnauthorized, resetUnauthorizedRedirect } from '@/shared/lib/api';

const assign = vi.fn();

function apiError(status: number, url: string): AxiosError {
  const config = { url, headers: {} } as InternalAxiosRequestConfig;
  const response = { status, data: { message: 'Erro' }, config } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);
}

// O jsdom não navega: a página atual e o assign são trocados por um location falso
function visit(path: string) {
  const url = new URL(path, 'http://localhost:3000');
  vi.stubGlobal('location', { pathname: url.pathname, search: url.search, assign });
}

describe('handleUnauthorized', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    assign.mockClear();
    resetUnauthorizedRedirect();
  });

  it('vai ao login com a página atual quando a sessão cai, e repassa o erro', async () => {
    visit('/transacoes?de=2026-11-01');
    const error = apiError(401, '/transactions');

    await expect(handleUnauthorized(error)).rejects.toBe(error);

    expect(assign).toHaveBeenCalledWith('/entrar?returnTo=%2Ftransacoes%3Fde%3D2026-11-01');
  });

  it('redireciona uma vez só com várias requisições falhando juntas', async () => {
    visit('/contas');

    await Promise.allSettled([
      handleUnauthorized(apiError(401, '/accounts')),
      handleUnauthorized(apiError(401, '/auth/me')),
      handleUnauthorized(apiError(401, '/categories')),
    ]);

    expect(assign).toHaveBeenCalledOnce();
  });

  it.each(['/auth/login', '/auth/logout'])('não redireciona no 401 de %s', async (url) => {
    visit('/contas');

    await expect(handleUnauthorized(apiError(401, url))).rejects.toBeInstanceOf(AxiosError);

    expect(assign).not.toHaveBeenCalled();
  });

  it.each(['/entrar', '/criar-conta'])('não redireciona estando em %s', async (path) => {
    visit(path);

    await expect(handleUnauthorized(apiError(401, '/auth/me'))).rejects.toBeInstanceOf(AxiosError);

    expect(assign).not.toHaveBeenCalled();
  });

  it('não mexe em outros erros', async () => {
    visit('/contas');

    await expect(handleUnauthorized(apiError(500, '/accounts'))).rejects.toBeInstanceOf(AxiosError);
    await expect(handleUnauthorized(new Error('rede'))).rejects.toThrow('rede');

    expect(assign).not.toHaveBeenCalled();
  });
});
