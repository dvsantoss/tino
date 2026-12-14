// @vitest-environment jsdom
import { TRANSACTION_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DETAIL_MESSAGES,
  TransactionDetail,
  type TransactionDetailHandle,
} from '@/domains/transactions/components/TransactionDetail';
import * as transactionsService from '@/domains/transactions/services/transactions';
import { account, category, transactionDetail, transferDetail } from '@/shared/testing/fixtures';

vi.mock('@/domains/transactions/services/transactions');

const service = vi.mocked(transactionsService);

const ACCOUNTS = [
  account({ id: 'card', name: 'Cartão de crédito', type: 'CREDIT_CARD' }),
  account({ id: 'savings', name: 'Reserva', type: 'SAVINGS' }),
  account({ id: 'checking', name: 'Conta corrente' }),
];
const CATEGORIES = [
  category({ id: 'leisure', name: 'Lazer' }),
  category({ id: 'shows', name: 'Shows e eventos', parentId: 'leisure' }),
  category({ id: 'salary', name: 'Salário', type: 'INCOME' }),
];
const DETAIL = transactionDetail({
  id: 't1',
  note: 'Com a galera',
  categoryHistory: {
    name: 'Lazer',
    color: '#D9779C',
    months: [
      { month: '2026-06-01', total: 34000 },
      { month: '2026-07-01', total: 30000 },
      { month: '2026-08-01', total: 38000 },
      { month: '2026-09-01', total: 34000 },
      { month: '2026-10-01', total: 34000 },
      { month: '2026-11-01', total: 41140 },
    ],
  },
});

function apiError(status: number, message = 'Erro'): AxiosError {
  const response = { status, data: { message } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function renderDetail({ isDesktop = true } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const props = {
    onClose: vi.fn(),
    onDeleted: vi.fn(),
    onNotFound: vi.fn(),
  };
  const ref = createRef<TransactionDetailHandle>();
  render(
    <QueryClientProvider client={queryClient}>
      <TransactionDetail
        ref={ref}
        id="t1"
        accounts={ACCOUNTS}
        categories={CATEGORIES}
        knownTags={[{ id: 'trip', name: 'Viagem-Recife', transactionCount: 3 }]}
        isDesktop={isDesktop}
        titleId="detail-title"
        {...props}
      />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), ref, ...props };
}

const amountInput = () => screen.getByLabelText<HTMLInputElement>('Valor');

describe('TransactionDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-25T12:00:00-03:00') });
    service.getTransaction.mockResolvedValue(DETAIL);
  });

  it('mostra data, conta, descrição, valor, categoria, nota e histórico', async () => {
    renderDetail();

    expect(await screen.findByDisplayValue('Ingresso festival')).toBeTruthy();
    expect(screen.getByText('21 nov 2026')).toBeTruthy();
    expect(screen.getByText('Cartão de crédito', { selector: 'span' })).toBeTruthy();
    expect(amountInput().value).toBe('380,00');
    expect(screen.getByText('−R$')).toBeTruthy();
    expect(screen.getByLabelText<HTMLSelectElement>('Categoria').value).toBe('shows');
    expect(screen.getByLabelText<HTMLSelectElement>('Conta').value).toBe('card');
    expect(screen.getByLabelText<HTMLTextAreaElement>('Nota').value).toBe('Com a galera');
    expect(screen.getByText('Histórico em Lazer')).toBeTruthy();
    expect(screen.getByText('nov: R$ 411,40')).toBeTruthy();
    expect(screen.getByText('Novembro já está 21% acima da média de Lazer.')).toBeTruthy();
    expect(screen.getByTitle('Média dos meses anteriores: R$ 340,00')).toBeTruthy();
  });

  it('mostra "Cancelar · Salvar" só quando algo mudou', async () => {
    const { user } = renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeTruthy();

    await user.type(screen.getByLabelText('Nota'), '!');
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
    expect(screen.getByLabelText<HTMLTextAreaElement>('Nota').value).toBe('Com a galera');
  });

  it('salva todos os campos e continua aberto', async () => {
    service.updateTransaction.mockResolvedValue({ ...DETAIL, note: 'Pago no débito' });
    const { user, onClose } = renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    await user.clear(amountInput());
    await user.type(amountInput(), '41050');
    await user.selectOptions(screen.getByLabelText('Conta'), 'savings');
    await user.selectOptions(screen.getByLabelText('Categoria'), 'leisure');
    await user.clear(screen.getByLabelText('Nota'));
    await user.type(screen.getByLabelText('Nota'), 'Pago no débito');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(service.updateTransaction).toHaveBeenCalledWith('t1', {
      type: 'EXPENSE',
      amount: 41050,
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'savings',
      categoryId: 'leisure',
      tags: [],
      note: 'Pago no débito',
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('mostra as tags com "+ tag"; adiciona, remove e salva com o formulário', async () => {
    service.getTransaction.mockResolvedValue({
      ...DETAIL,
      tags: [
        { id: 'a', name: 'namorada' },
        { id: 'b', name: 'trabalho' },
      ],
    });
    service.updateTransaction.mockResolvedValue(DETAIL);
    const { user } = renderDetail();

    const group = await screen.findByRole('group', { name: 'Tags' });
    expect(
      within(group)
        .getAllByRole('listitem')
        .map((item) => item.firstChild?.textContent),
    ).toEqual(['#namorada', '#trabalho']);

    await user.click(within(group).getByRole('button', { name: 'Remover #trabalho' }));
    await user.click(within(group).getByRole('button', { name: '+ tag' }));
    const input = screen.getByRole('combobox', { name: 'Tags' });
    expect(document.activeElement).toBe(input);
    await user.type(input, 'viagem{ArrowDown}{Enter}');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(service.updateTransaction.mock.calls[0]?.[1]).toMatchObject({
      tags: ['namorada', 'Viagem-Recife'],
    });
  });

  it('trocar o tipo limpa a categoria e só oferece as do novo tipo', async () => {
    const { user } = renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    await user.click(screen.getByRole('button', { name: 'Receita' }));

    const select = screen.getByLabelText<HTMLSelectElement>('Categoria');
    expect(select.value).toBe('');
    expect(within(select).queryByText('Lazer')).toBeNull();
    expect(within(select).getByText('Salário')).toBeTruthy();
    expect(screen.getByText('+R$')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByText(TRANSACTION_MESSAGES.categoryRequired)).toBeTruthy();
    expect(service.updateTransaction).not.toHaveBeenCalled();
  });

  it('mostra o erro que a API mandou e mantém a edição', async () => {
    service.updateTransaction.mockRejectedValue(apiError(400, TRANSACTION_MESSAGES.dateInvalid));
    const { user } = renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    await user.type(screen.getByLabelText('Nota'), '!');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect((await screen.findByRole('alert')).textContent).toBe(TRANSACTION_MESSAGES.dateInvalid);
    expect(screen.getByLabelText<HTMLTextAreaElement>('Nota').value).toBe('Com a galera!');
  });

  it('pede confirmação para excluir; cancelar não chama a API', async () => {
    service.deleteTransaction.mockResolvedValue();
    const { user, onDeleted } = renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(screen.getByText(DETAIL_MESSAGES.confirmDelete)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(service.deleteTransaction).not.toHaveBeenCalled();
    expect(screen.queryByText(DETAIL_MESSAGES.confirmDelete)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    const confirmation = screen.getByRole('group', { name: DETAIL_MESSAGES.confirmDelete });
    await user.click(within(confirmation).getByRole('button', { name: 'Excluir' }));

    expect(service.deleteTransaction).toHaveBeenCalledWith('t1');
    expect(onDeleted).toHaveBeenCalled();
  });

  it('avisa quando a exclusão falha e continua aberto', async () => {
    service.deleteTransaction.mockRejectedValue(apiError(500));
    const { user, onDeleted } = renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    const confirmation = screen.getByRole('group', { name: DETAIL_MESSAGES.confirmDelete });
    await user.click(within(confirmation).getByRole('button', { name: 'Excluir' }));

    expect((await screen.findByRole('alert')).textContent).toBe(DETAIL_MESSAGES.deleteError);
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('sai direto sem alteração e pergunta antes de descartar uma alteração', async () => {
    const { user, ref, onClose } = renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    await user.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText('Nota'), '!');
    const leave = vi.fn();
    ref.current!.requestLeave(leave);
    expect(await screen.findByText(DETAIL_MESSAGES.confirmDiscard)).toBeTruthy();
    expect(leave).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Continuar editando' }));
    expect(leave).not.toHaveBeenCalled();
    expect(screen.getByLabelText<HTMLTextAreaElement>('Nota').value).toBe('Com a galera!');

    await user.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('mostra carregando e, no erro, "Tentar de novo"', async () => {
    service.getTransaction.mockRejectedValueOnce(apiError(500));
    const { user } = renderDetail();

    expect(screen.getByText(DETAIL_MESSAGES.loading)).toBeTruthy();
    expect((await screen.findByRole('alert')).textContent).toContain(DETAIL_MESSAGES.loadError);

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByDisplayValue('Ingresso festival')).toBeTruthy();
  });

  it('avisa quem abriu quando a transação não existe (404)', async () => {
    service.getTransaction.mockRejectedValue(apiError(404));
    const { onNotFound } = renderDetail();

    await vi.waitFor(() => expect(onNotFound).toHaveBeenCalled());
  });

  it('marca a conta arquivada atual na lista de contas', async () => {
    service.getTransaction.mockResolvedValue({
      ...DETAIL,
      account: { id: 'old', name: 'Antiga', archived: true },
    });
    renderDetail();
    await screen.findByDisplayValue('Ingresso festival');

    const select = screen.getByLabelText<HTMLSelectElement>('Conta');
    expect(select.value).toBe('old');
    expect(within(select).getByText('Antiga (arquivada)')).toBeTruthy();
  });

  it('no celular, usa o cabeçalho "Voltar · Transação" e o Salvar aparece com alteração', async () => {
    const { user, onClose } = renderDetail({ isDesktop: false });
    await screen.findByDisplayValue('Ingresso festival');

    expect(screen.getByRole('heading', { name: 'Transação' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Fechar detalhes' })).toBeNull();
    // O DialogHeader tem o "×" do desktop, escondido por CSS: no jsdom os dois existem
    await user.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(onClose).toHaveBeenCalled();

    await user.type(screen.getByLabelText('Nota'), '!');
    expect(screen.getAllByRole('button', { name: 'Salvar' })).toHaveLength(2);
  });

  describe('transferência', () => {
    const TRANSFER = transferDetail({
      id: 't1',
      account: { id: 'checking', name: 'Conta corrente', archived: false },
      toAccount: { id: 'savings', name: 'Reserva', archived: false },
    });

    beforeEach(() => service.getTransaction.mockResolvedValue(TRANSFER));

    it('mostra De e Para, o valor com "⇄", sem tipo, categoria nem histórico', async () => {
      renderDetail();

      expect(await screen.findByDisplayValue('Reserva do mês')).toBeTruthy();
      expect(screen.getByText('Transferência', { selector: 'span' })).toBeTruthy();
      expect(screen.getByText('⇄ R$')).toBeTruthy();
      expect(amountInput().value).toBe('1.500,00');
      expect(screen.getByLabelText<HTMLSelectElement>('De').value).toBe('checking');
      expect(screen.getByLabelText<HTMLSelectElement>('Para').value).toBe('savings');
      expect(
        Array.from(screen.getByLabelText<HTMLSelectElement>('Para').options).map(
          (option) => option.value,
        ),
      ).not.toContain('checking');
      expect(screen.queryByRole('group', { name: 'Tipo' })).toBeNull();
      expect(screen.queryByLabelText('Categoria')).toBeNull();
      expect(screen.queryByText(/Histórico em/)).toBeNull();
    });

    it('salva o corpo da transferência com as duas contas', async () => {
      service.updateTransaction.mockResolvedValue({ ...TRANSFER, amount: 20000 });
      const { user } = renderDetail();
      await screen.findByDisplayValue('Reserva do mês');

      await user.clear(amountInput());
      await user.type(amountInput(), '20000');
      await user.selectOptions(screen.getByLabelText('Para'), 'card');
      await user.click(screen.getByRole('button', { name: 'Salvar' }));

      expect(service.updateTransaction).toHaveBeenCalledWith('t1', {
        type: 'TRANSFER',
        amount: 20000,
        description: 'Reserva do mês',
        date: '2026-11-21',
        accountId: 'checking',
        toAccountId: 'card',
        tags: [],
        note: null,
      });
    });

    it('pede a confirmação própria da transferência antes de excluir', async () => {
      service.deleteTransaction.mockResolvedValue();
      const { user, onDeleted } = renderDetail();
      await screen.findByDisplayValue('Reserva do mês');

      await user.click(screen.getByRole('button', { name: 'Excluir' }));
      expect(screen.getByText(DETAIL_MESSAGES.confirmDeleteTransfer)).toBeTruthy();
      expect(service.deleteTransaction).not.toHaveBeenCalled();

      const confirmation = screen.getByText(DETAIL_MESSAGES.confirmDeleteTransfer).parentElement!;
      await user.click(within(confirmation).getByRole('button', { name: 'Excluir' }));

      expect(service.deleteTransaction).toHaveBeenCalledWith('t1');
      expect(onDeleted).toHaveBeenCalled();
    });

    it('no celular, o título é "Transferência"', async () => {
      renderDetail({ isDesktop: false });

      expect(await screen.findByRole('heading', { name: 'Transferência' })).toBeTruthy();
    });
  });
});
