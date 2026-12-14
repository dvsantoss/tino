// @vitest-environment jsdom
import { TRANSACTION_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useEditTransactionForm } from '@/domains/transactions/hooks/useEditTransactionForm';
import {
  updateTransaction,
  type TransactionDetail,
} from '@/domains/transactions/services/transactions';
import { transactionDetail, transferDetail } from '@/shared/testing/fixtures';

vi.mock('@/domains/transactions/services/transactions', () => ({
  updateTransaction: vi.fn(),
}));

const DETAIL = transactionDetail({ id: 't1', note: 'Com a galera' });

function renderForm(initial: TransactionDetail = DETAIL) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(({ detail }) => useEditTransactionForm(detail), {
    wrapper,
    initialProps: { detail: initial },
  });
}

function apiError(status: number, message: string): AxiosError {
  const response = { status, data: { message } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

describe('useEditTransactionForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('parte do detalhe, com o valor sem sinal, e sem alteração', () => {
    const { result } = renderForm();

    expect(result.current.values).toEqual({
      type: 'EXPENSE',
      amount: '380,00',
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'card',
      toAccountId: '',
      categoryId: 'shows',
      tags: [],
      note: 'Com a galera',
    });
    expect(result.current.isDirty).toBe(false);
  });

  it('parte da transferência com origem, destino, sem categoria, e salva o corpo dela', async () => {
    const transfer = transferDetail({ id: 'out', note: 'Reserva' });
    vi.mocked(updateTransaction).mockResolvedValue(transfer);
    const { result } = renderForm(transfer);

    expect(result.current.values).toEqual({
      type: 'TRANSFER',
      amount: '1.500,00',
      description: 'Reserva do mês',
      date: '2026-11-21',
      accountId: 'checking',
      toAccountId: 'reserve',
      categoryId: '',
      tags: [],
      note: 'Reserva',
    });

    act(() => result.current.change('amount', '2.000,00'));
    await act(async () => {
      await result.current.submit();
    });

    expect(vi.mocked(updateTransaction).mock.calls[0]).toEqual([
      'out',
      {
        type: 'TRANSFER',
        amount: 200000,
        description: 'Reserva do mês',
        date: '2026-11-21',
        accountId: 'checking',
        toAccountId: 'reserve',
        tags: [],
        note: 'Reserva',
      },
    ]);
  });

  it('parte das tags do detalhe; mexer nelas é alteração e vai no corpo', async () => {
    const detail = transactionDetail({
      id: 't1',
      tags: [
        { id: 'a', name: 'namorada' },
        { id: 'b', name: 'viagem' },
      ],
    });
    vi.mocked(updateTransaction).mockResolvedValue(detail);
    const { result } = renderForm(detail);
    expect(result.current.values.tags).toEqual(['namorada', 'viagem']);
    expect(result.current.isDirty).toBe(false);

    act(() => result.current.change('tags', ['viagem']));
    expect(result.current.isDirty).toBe(true);
    act(() => result.current.change('tags', ['namorada', 'viagem']));
    expect(result.current.isDirty).toBe(false);

    act(() => result.current.change('tags', ['viagem', 'trabalho']));
    await act(() => result.current.submit());

    expect(vi.mocked(updateTransaction).mock.calls[0]?.[1]).toMatchObject({
      tags: ['viagem', 'trabalho'],
    });
  });

  it('limpa o destino quando a origem vira a mesma conta', () => {
    const { result } = renderForm(transferDetail({ id: 'out' }));

    act(() => result.current.change('accountId', 'reserve'));

    expect(result.current.values).toMatchObject({ accountId: 'reserve', toAccountId: '' });
  });

  it('sabe quando há alteração e volta ao original no reset', () => {
    const { result } = renderForm();

    act(() => result.current.change('note', 'Outra nota'));
    expect(result.current.isDirty).toBe(true);

    act(() => result.current.reset());
    expect(result.current.isDirty).toBe(false);
    expect(result.current.values.note).toBe('Com a galera');
  });

  it('trocar o tipo limpa a categoria', () => {
    const { result } = renderForm();

    act(() => result.current.changeType('INCOME'));

    expect(result.current.values).toMatchObject({ type: 'INCOME', categoryId: '' });
  });

  it('não envia com campo inválido e mostra a mensagem no campo', async () => {
    const { result } = renderForm();
    act(() => result.current.change('amount', ''));

    let saved = true;
    await act(async () => {
      saved = await result.current.submit();
    });

    expect(saved).toBe(false);
    expect(result.current.errors.amount).toBe(TRANSACTION_MESSAGES.amountRequired);
    expect(updateTransaction).not.toHaveBeenCalled();
  });

  it('envia o formulário inteiro e passa a partir do que foi gravado', async () => {
    const saved = transactionDetail({ id: 't1', amount: -41050, note: 'Pago no débito' });
    vi.mocked(updateTransaction).mockResolvedValue(saved);
    const { result } = renderForm();
    act(() => result.current.change('amount', '410,50'));
    act(() => result.current.change('note', ' Pago no débito '));

    await act(() => result.current.submit());

    expect(updateTransaction).toHaveBeenCalledWith('t1', {
      type: 'EXPENSE',
      amount: 41050,
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'card',
      categoryId: 'shows',
      tags: [],
      note: 'Pago no débito',
    });
    expect(result.current.isDirty).toBe(false);
    expect(result.current.values).toMatchObject({ amount: '410,50', note: 'Pago no débito' });
  });

  it('mostra a mensagem que a API mandou e mantém a edição', async () => {
    vi.mocked(updateTransaction).mockRejectedValue(
      apiError(400, TRANSACTION_MESSAGES.accountArchived),
    );
    const { result } = renderForm();
    act(() => result.current.change('accountId', 'old'));

    await act(() => result.current.submit());

    expect(result.current.submitError).toBe(TRANSACTION_MESSAGES.accountArchived);
    expect(result.current.isDirty).toBe(true);
  });

  it('adota o detalhe buscado de novo só quando não há edição pendente', () => {
    const { result, rerender } = renderForm();

    rerender({ detail: { ...DETAIL, description: 'Mudou em outra tela' } });
    expect(result.current.values.description).toBe('Mudou em outra tela');

    act(() => result.current.change('note', 'Editando'));
    rerender({ detail: { ...DETAIL, description: 'Mudou de novo' } });
    expect(result.current.values).toMatchObject({
      description: 'Mudou em outra tela',
      note: 'Editando',
    });
  });
});
