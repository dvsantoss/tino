// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useLogout } from '@/domains/auth/hooks/useLogout';

const service = vi.hoisted(() => ({ logout: vi.fn() }));
const router = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('@/domains/auth/services/auth', () => service);
vi.mock('next/navigation', () => ({ useRouter: () => router }));

function apiError(status: number): AxiosError {
  const response = { status, data: { message: 'Erro' } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function renderLogout() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(['me'], { id: 'user-1', name: 'Ana', email: 'ana@exemplo.com' });
  const clear = vi.spyOn(queryClient, 'clear');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useLogout(), { wrapper });
  return { result, queryClient, clear };
}

describe('useLogout', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['a API encerra a sessão', () => service.logout.mockResolvedValue(undefined)],
    ['a sessão já era inválida (401)', () => service.logout.mockRejectedValue(apiError(401))],
    ['a API falha (500)', () => service.logout.mockRejectedValue(apiError(500))],
    ['a rede falha', () => service.logout.mockRejectedValue(new AxiosError('Network Error'))],
  ])('limpa o cache e vai para o login quando %s', async (_case, arrange) => {
    arrange();
    const { result, queryClient, clear } = renderLogout();

    act(() => result.current.signOut());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/entrar'));
    expect(clear).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(['me'])).toBeUndefined();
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
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/entrar'));
  });
});
