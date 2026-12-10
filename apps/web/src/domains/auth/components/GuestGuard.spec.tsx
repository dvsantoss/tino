// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { AxiosError } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GuestGuard } from '@/domains/auth/components/GuestGuard';

const service = vi.hoisted(() => ({ getSession: vi.fn() }));
const router = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('@/domains/auth/services/auth', () => service);
vi.mock('next/navigation', () => ({ useRouter: () => router }));

function renderGuard() {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <GuestGuard>
        <p>formulário</p>
      </GuestGuard>
    </QueryClientProvider>,
  );
}

describe('GuestGuard', () => {
  afterEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('mostra a tela de entrada para quem não tem sessão', async () => {
    service.getSession.mockRejectedValue(new AxiosError('401'));

    renderGuard();

    expect(await screen.findByText('formulário')).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('não mostra nada enquanto confere a sessão', () => {
    service.getSession.mockReturnValue(new Promise(() => {}));

    renderGuard();

    expect(screen.queryByText('formulário')).toBeNull();
  });

  it('leva quem já entrou para a Visão geral', async () => {
    service.getSession.mockResolvedValue({ id: '1', name: 'Ana', email: 'ana@exemplo.com' });

    renderGuard();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(screen.queryByText('formulário')).toBeNull();
  });

  it('leva quem já entrou para o returnTo seguro', async () => {
    window.history.replaceState(null, '', '/entrar?returnTo=%2Fcontas');
    service.getSession.mockResolvedValue({ id: '1', name: 'Ana', email: 'ana@exemplo.com' });

    renderGuard();

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/contas'));
  });
});
