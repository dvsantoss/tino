// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLogout } from '@/domains/auth/hooks/useLogout';

const service = vi.hoisted(() => ({ logout: vi.fn() }));
const replace = vi.fn();

vi.mock('@/domains/auth/services/auth', () => service);

function apiError(status: number): AxiosError {
  const response = { status, data: { message: 'Erro' } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function renderLogout() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useLogout(), { wrapper });
  return { result };
}

describe('useLogout', () => {
  beforeEach(() => {
    // O jsdom não navega: o location.replace é trocado por um mock
    vi.stubGlobal('location', { replace });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it.each([
    ['a API encerra a sessão', () => service.logout.mockResolvedValue(undefined)],
    ['a sessão já era inválida (401)', () => service.logout.mockRejectedValue(apiError(401))],
    ['a API falha (500)', () => service.logout.mockRejectedValue(apiError(500))],
    ['a rede falha', () => service.logout.mockRejectedValue(new AxiosError('Network Error'))],
  ])('recarrega na tela de login, descartando o cache, quando %s', async (_case, arrange) => {
    arrange();
    const { result } = renderLogout();

    act(() => result.current.signOut());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/entrar'));
  });

  it('chama a API uma vez só com dois cliques seguidos, e mostra que está saindo', async () => {
    let finish: () => void = () => {};
    service.logout.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = renderLogout();

    act(() => {
      result.current.signOut();
      result.current.signOut();
    });

    await waitFor(() => expect(result.current.isSigningOut).toBe(true));
    expect(service.logout).toHaveBeenCalledOnce();

    finish();
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/entrar'));
  });
});
