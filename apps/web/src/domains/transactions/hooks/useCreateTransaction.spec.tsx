// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useCreateTransaction } from '@/domains/transactions/hooks/useCreateTransaction';
import { createTransaction } from '@/domains/transactions/services/transactions';

vi.mock('@/domains/transactions/services/transactions', () => ({
  createTransaction: vi.fn(),
}));

describe('useCreateTransaction', () => {
  it('invalida contas (com o patrimônio), categorias, transações, orçamentos, a visão geral e as tags ao salvar', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    vi.mocked(createTransaction).mockResolvedValue({
      id: 't1',
      type: 'EXPENSE',
      amount: -100,
      date: '2026-11-21',
      description: 'Café',
      accountId: 'a',
      categoryId: 'c',
      tags: [],
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useCreateTransaction(), { wrapper });

    await act(() =>
      result.current.mutateAsync({
        type: 'EXPENSE',
        amount: 100,
        date: '2026-11-21',
        accountId: 'a',
        categoryId: 'c',
        tags: [],
      }),
    );

    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ['accounts'],
      ['categories'],
      ['transactions'],
      ['budgets'],
      ['dashboard'],
      ['tags'],
    ]);
  });
});
