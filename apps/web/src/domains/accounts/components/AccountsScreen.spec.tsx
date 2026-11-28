// @vitest-environment jsdom
import { ACCOUNT_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountsScreen } from '@/domains/accounts/components/AccountsScreen';
import type { Account } from '@/domains/accounts/services/accounts';

const service = vi.hoisted(() => ({
  listAccounts: vi.fn(),
  createAccount: vi.fn(),
  updateAccount: vi.fn(),
  deleteAccount: vi.fn(),
}));

vi.mock('@/domains/accounts/services/accounts', () => service);

const CHECKING: Account = {
  id: 'checking',
  name: 'Conta corrente',
  type: 'CHECKING',
  initialBalance: 624030,
  archived: false,
};
const CARD: Account = {
  id: 'card',
  name: 'Cartão principal',
  type: 'CREDIT_CARD',
  initialBalance: -128490,
  archived: false,
};
const OLD: Account = {
  id: 'old',
  name: 'Poupança antiga',
  type: 'SAVINGS',
  initialBalance: 0,
  archived: true,
};

function apiError(status: number): AxiosError {
  const response = { status, data: { message: 'Erro' } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AccountsScreen />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

function dialog() {
  return within(screen.getByRole('dialog'));
}

describe('AccountsScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    service.listAccounts.mockResolvedValue([CHECKING, CARD, OLD]);
  });

  it('avisa enquanto carrega', () => {
    service.listAccounts.mockReturnValue(new Promise(() => {}));
    renderScreen();

    expect(screen.getByRole('status').textContent).toBe('Carregando contas…');
  });

  it('mostra o erro e tenta de novo', async () => {
    service.listAccounts.mockRejectedValueOnce(apiError(500));
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('button', { name: 'Editar Conta corrente' })).toBeTruthy();
    expect(service.listAccounts).toHaveBeenCalledTimes(2);
  });

  it('sem contas, mostra o estado vazio com "Nova conta"', async () => {
    service.listAccounts.mockResolvedValue([]);
    renderScreen();

    expect(await screen.findByText('Nenhuma conta cadastrada ainda.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Nova conta' })).toHaveLength(2);
  });

  it('agrupa as contas ativas por tipo e guarda as arquivadas à parte', async () => {
    renderScreen();

    const headings = await screen.findAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Contas bancárias',
      'Cartões de crédito',
      'Arquivadas (1)',
    ]);
    const list = within(screen.getByRole('region', { name: 'Lista de contas' }));
    expect(list.getByText('Cartão de crédito')).toBeTruthy();
  });

  it('cria uma conta e fecha o formulário', async () => {
    service.createAccount.mockResolvedValue({ ...CHECKING, id: 'new', name: 'Carteira' });
    const user = renderScreen();
    await screen.findByText('Conta corrente');

    await user.click(screen.getByRole('button', { name: 'Nova conta' }));
    await user.type(dialog().getByLabelText('Nome'), ' Carteira ');
    await user.selectOptions(dialog().getByLabelText('Tipo'), 'CASH');
    await user.type(dialog().getByLabelText('Saldo inicial'), '340,25');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(service.createAccount.mock.calls[0]?.[0]).toEqual({
      name: 'Carteira',
      type: 'CASH',
      initialBalance: 34025,
    });
    expect(service.listAccounts).toHaveBeenCalledTimes(2);
  });

  it('não envia o formulário inválido e mostra o erro no campo', async () => {
    const user = renderScreen();
    await screen.findByText('Conta corrente');

    await user.click(screen.getByRole('button', { name: 'Nova conta' }));
    await user.type(dialog().getByLabelText('Saldo inicial'), 'abc');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

    expect(dialog().getByText(ACCOUNT_MESSAGES.nameRequired)).toBeTruthy();
    expect(dialog().getByText(ACCOUNT_MESSAGES.balanceInvalid)).toBeTruthy();
    expect(service.createAccount).not.toHaveBeenCalled();
  });

  it('edita o cartão mostrando a dívida em positivo', async () => {
    service.updateAccount.mockResolvedValue(CARD);
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Editar Cartão principal' }));
    const balance = dialog().getByLabelText('Saldo devedor inicial');
    expect((balance as HTMLInputElement).value).toBe('1.284,90');

    await user.clear(balance);
    await user.type(balance, '1.500,00');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

    await waitFor(() =>
      expect(service.updateAccount).toHaveBeenCalledWith('card', {
        name: 'Cartão principal',
        type: 'CREDIT_CARD',
        initialBalance: -150000,
      }),
    );
  });

  it('mostra nome repetido no campo quando a API responde 409', async () => {
    service.updateAccount.mockRejectedValue(apiError(409));
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Editar Conta corrente' }));
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

    expect(await dialog().findByText(ACCOUNT_MESSAGES.nameTaken)).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('arquiva a conta pelo formulário', async () => {
    service.updateAccount.mockResolvedValue({ ...CHECKING, archived: true });
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Editar Conta corrente' }));
    await user.click(dialog().getByRole('button', { name: 'Arquivar' }));

    await waitFor(() =>
      expect(service.updateAccount).toHaveBeenCalledWith('checking', { archived: true }),
    );
  });

  it('exclui depois de confirmar', async () => {
    service.deleteAccount.mockResolvedValue(undefined);
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Editar Conta corrente' }));
    await user.click(dialog().getByRole('button', { name: 'Excluir' }));
    expect(dialog().getByText('Excluir a conta Conta corrente?')).toBeTruthy();
    await user.click(dialog().getByRole('button', { name: 'Excluir' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(service.deleteAccount.mock.calls[0]?.[0]).toBe('checking');
  });

  it('com transações, recusa excluir e oferece arquivar', async () => {
    service.deleteAccount.mockRejectedValue(apiError(409));
    service.updateAccount.mockResolvedValue({ ...CHECKING, archived: true });
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Editar Conta corrente' }));
    await user.click(dialog().getByRole('button', { name: 'Excluir' }));
    await user.click(dialog().getByRole('button', { name: 'Excluir' }));

    expect(await dialog().findByText(ACCOUNT_MESSAGES.hasTransactions)).toBeTruthy();
    await user.click(dialog().getByRole('button', { name: 'Arquivar' }));

    await waitFor(() =>
      expect(service.updateAccount).toHaveBeenCalledWith('checking', { archived: true }),
    );
  });

  it('desarquiva pela lista de arquivadas', async () => {
    service.updateAccount.mockResolvedValue({ ...OLD, archived: false });
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Desarquivar' }));

    await waitFor(() =>
      expect(service.updateAccount).toHaveBeenCalledWith('old', { archived: false }),
    );
  });
});
