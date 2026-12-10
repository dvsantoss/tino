// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { AxiosError } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SignedInShell } from '@/domains/auth/components/SignedInShell';
import { NewTransactionProvider } from '@/shared/components/layout/NewTransactionContext';

const service = vi.hoisted(() => ({ getSession: vi.fn(), logout: vi.fn() }));

vi.mock('@/domains/auth/services/auth', () => service);
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

function renderShell() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NewTransactionProvider>
        <SignedInShell>
          <p>conteúdo</p>
        </SignedInShell>
      </NewTransactionProvider>
    </QueryClientProvider>,
  );
}

describe('SignedInShell', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('monta a moldura com o usuário da sessão', async () => {
    service.getSession.mockResolvedValue({ id: '1', name: 'Ana', email: 'ana@exemplo.com' });

    renderShell();

    expect(await screen.findByText('conteúdo')).toBeTruthy();
    expect(screen.getByLabelText('Conta: Ana')).toBeTruthy();
  });

  it('não mostra moldura nem conteúdo enquanto confere a sessão ou sem sessão', async () => {
    service.getSession.mockReturnValue(new Promise(() => {}));
    renderShell();
    expect(screen.queryByText('conteúdo')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();

    service.getSession.mockRejectedValue(new AxiosError('401'));
    renderShell();
    await Promise.resolve();
    expect(screen.queryByText('conteúdo')).toBeNull();
  });
});
