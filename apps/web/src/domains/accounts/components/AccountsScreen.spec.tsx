// @vitest-environment jsdom
import { ACCOUNT_MESSAGES, addMonths, today } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountsScreen } from '@/domains/accounts/components/AccountsScreen';
import type { Account, NetWorthPoint } from '@/domains/accounts/services/accounts';

const service = vi.hoisted(() => ({
  listAccounts: vi.fn(),
  getNetWorthHistory: vi.fn(),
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
  balance: 624030,
  balanceHistory: [624030, 624030, 624030, 624030, 624030, 624030, 624030],
  lastTransactionDate: today(),
};
const CARD: Account = {
  id: 'card',
  name: 'Cartão principal',
  type: 'CREDIT_CARD',
  initialBalance: -128490,
  archived: false,
  balance: -128490,
  balanceHistory: [-128490, -128490, -128490, -128490, -128490, -128490, -128490],
  lastTransactionDate: null,
};
const OLD: Account = {
  id: 'old',
  name: 'Poupança antiga',
  type: 'SAVINGS',
  initialBalance: 0,
  archived: true,
  balance: 0,
  balanceHistory: [0, 0, 0, 0, 0, 0, 0],
  lastTransactionDate: null,
};

const HISTORY: NetWorthPoint[] = Array.from({ length: 12 }, (_, index) => ({
  date: addMonths(today(), index - 11),
  amount: 400000 + index * 10000,
}));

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
    service.getNetWorthHistory.mockResolvedValue(HISTORY);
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

  it('enquanto a série carrega, a tela toda mostra carregando, sem números parciais', () => {
    service.getNetWorthHistory.mockReturnValue(new Promise(() => {}));
    renderScreen();

    expect(screen.getByRole('status').textContent).toBe('Carregando contas…');
    expect(screen.queryByText('Patrimônio líquido')).toBeNull();
  });

  it('se a série falha, a tela toda mostra o erro e "Tentar de novo" refaz as duas', async () => {
    service.getNetWorthHistory.mockRejectedValueOnce(apiError(500));
    const user = renderScreen();

    expect(await screen.findByText('Não foi possível carregar as contas.')).toBeTruthy();
    expect(screen.queryByText('Patrimônio líquido')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Patrimônio líquido')).toBeTruthy();
    expect(service.listAccounts).toHaveBeenCalledTimes(2);
    expect(service.getNetWorthHistory).toHaveBeenCalledTimes(2);
  });

  it('mostra a variação e o gráfico sob o patrimônio', async () => {
    renderScreen();

    expect(await screen.findByTestId('net-worth-chart')).toBeTruthy();
    expect(
      screen.getByText(/nos últimos 12 meses/).textContent?.replaceAll('\u00a0', ' '),
    ).toContain('R$ 1.100,00');
  });

  it('depois de mudar uma conta, busca a série de novo', async () => {
    service.updateAccount.mockResolvedValue({ ...CHECKING, archived: true });
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Editar Conta corrente' }));
    await user.click(dialog().getByRole('button', { name: 'Arquivar' }));

    await waitFor(() => expect(service.getNetWorthHistory).toHaveBeenCalledTimes(2));
  });

  it('sem contas, mostra o estado vazio com "Nova conta"', async () => {
    service.listAccounts.mockResolvedValue([]);
    renderScreen();

    expect(await screen.findByText('Nenhuma conta por aqui')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Nova conta' })).toHaveLength(2);
  });

  it('agrupa as contas ativas por tipo e guarda as arquivadas à parte', async () => {
    renderScreen();

    const headings = await screen.findAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Patrimônio líquido',
      'Contas bancárias',
      'Cartões de crédito',
      'Arquivadas (1)',
      'Composição dos ativos',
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
    await user.type(dialog().getByLabelText('Saldo inicial'), '34025');
    expect(dialog().getByLabelText<HTMLInputElement>('Saldo inicial').value).toBe('340,25');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(service.createAccount.mock.calls[0]?.[0]).toEqual({
      name: 'Carteira',
      type: 'CASH',
      initialBalance: 34025,
    });
    expect(service.listAccounts).toHaveBeenCalledTimes(2);
  });

  it('formata o saldo ao digitar e mantém o sinal de negativo', async () => {
    service.createAccount.mockResolvedValue({ ...CHECKING, id: 'new', name: 'Especial' });
    const user = renderScreen();
    await screen.findByText('Conta corrente');

    await user.click(screen.getByRole('button', { name: 'Nova conta' }));
    await user.type(dialog().getByLabelText('Nome'), 'Especial');
    const balance = dialog().getByLabelText<HTMLInputElement>('Saldo inicial');
    await user.type(balance, '-150000');
    expect(balance.value).toBe('−1.500,00');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(service.createAccount.mock.calls[0]?.[0]).toEqual({
      name: 'Especial',
      type: 'CHECKING',
      initialBalance: -150000,
    });
  });

  it('não envia o formulário inválido e mostra o erro no campo', async () => {
    const user = renderScreen();
    await screen.findByText('Conta corrente');

    await user.click(screen.getByRole('button', { name: 'Nova conta' }));
    // Letras nem entram; o sinal sozinho não é um valor
    await user.type(dialog().getByLabelText('Saldo inicial'), '-');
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

  describe('números da tela', () => {
    const text = (element: HTMLElement) => (element.textContent ?? '').replaceAll('\u00a0', ' ');
    const withBalance = (account: Account, balance: number, overrides: Partial<Account> = {}) => ({
      ...account,
      balance,
      balanceHistory: [balance, balance, balance, balance, balance, balance, balance],
      ...overrides,
    });
    const EXAMPLE: Account[] = [
      withBalance(CHECKING, 624030),
      withBalance({ ...CHECKING, id: 'digital', name: 'Conta digital' }, 100000),
      withBalance({ ...CHECKING, id: 'reserve', name: 'Reserva', type: 'SAVINGS' }, 1085000),
      withBalance({ ...CHECKING, id: 'cash', name: 'Carteira', type: 'CASH' }, 34025),
      CARD,
    ];

    it('mostra patrimônio, ativos e passivos do exemplo', async () => {
      service.listAccounts.mockResolvedValue(EXAMPLE);
      renderScreen();

      const summary = await screen.findByRole('region', { name: 'Patrimônio' });
      expect(text(summary)).toContain('R$17.145,65');
      expect(text(summary)).toContain('Ativos');
      expect(text(summary)).toContain('R$ 18.430,55');
      expect(text(summary)).toContain('R$ 1.284,90');
    });

    it('patrimônio negativo leva "−" e a cor de Alerta', async () => {
      service.listAccounts.mockResolvedValue([CARD]);
      renderScreen();

      const summary = await screen.findByRole('region', { name: 'Patrimônio' });
      expect(text(summary)).toContain('−R$');
      expect(text(summary)).toContain('1.284,90');
      expect(summary.querySelector('.text-alert')).not.toBeNull();
    });

    it('mostra o total de cada grupo e o saldo de cada conta', async () => {
      service.listAccounts.mockResolvedValue(EXAMPLE);
      renderScreen();

      const list = within(await screen.findByRole('region', { name: 'Lista de contas' }));
      const bank = list
        .getByRole('heading', { name: 'Contas bancárias' })
        .closest('div')!.parentElement!;
      expect(text(bank)).toContain('R$ 7.240,30');
      const card = list.getByRole('button', { name: 'Editar Cartão principal' });
      expect(text(card)).toContain('−R$ 1.284,90');
      expect(card.querySelector('.text-alert')).not.toBeNull();
      expect(text(card)).toContain('sem transações');
      expect(text(list.getByRole('button', { name: 'Editar Conta corrente' }))).toContain('hoje');
    });

    it('o "atualizado" mostra a data da última transação', async () => {
      service.listAccounts.mockResolvedValue([
        withBalance(CHECKING, 100, { lastTransactionDate: addMonths(today(), -12) }),
      ]);
      renderScreen();

      const row = await screen.findByRole('button', { name: 'Editar Conta corrente' });
      expect(text(row)).toMatch(/\d{1,2} \p{L}{3} \d{4}/u);
    });

    it('o mini-gráfico é decorativo', async () => {
      service.listAccounts.mockResolvedValue(EXAMPLE);
      renderScreen();

      const row = await screen.findByRole('button', { name: 'Editar Conta corrente' });
      expect(row.querySelector('[data-testid="sparkline"]')?.getAttribute('aria-hidden')).toBe(
        'true',
      );
    });

    it('a composição tem a barra nomeada e a legenda do exemplo', async () => {
      service.listAccounts.mockResolvedValue(EXAMPLE);
      renderScreen();

      const bar = await screen.findByRole('img', { name: 'Distribuição do saldo entre as contas' });
      expect(bar.children).toHaveLength(4);
      const panel = within(screen.getByRole('complementary'));
      expect(panel.getByText('58,9%')).toBeTruthy();
      expect(panel.getByText('33,9%')).toBeTruthy();
      expect(panel.getByText('5,4%')).toBeTruthy();
      expect(panel.getByText('1,8%')).toBeTruthy();
    });

    it('sem saldo positivo, a composição mostra a mensagem e não a barra', async () => {
      service.listAccounts.mockResolvedValue([CARD]);
      renderScreen();

      expect(await screen.findByText('Nenhuma conta com saldo positivo.')).toBeTruthy();
      expect(
        screen.queryByRole('img', { name: 'Distribuição do saldo entre as contas' }),
      ).toBeNull();
    });

    it('arquivada fica fora dos totais e continua em "Arquivadas"', async () => {
      service.listAccounts.mockResolvedValue([
        withBalance(CHECKING, 1000),
        withBalance(OLD, 999999),
      ]);
      renderScreen();

      const summary = await screen.findByRole('region', { name: 'Patrimônio' });
      expect(text(summary)).toContain('R$10,00');
      expect(screen.getByText('Arquivadas (1)')).toBeTruthy();
    });

    it('sem contas ativas, o estado vazio abre o formulário e some o patrimônio', async () => {
      service.listAccounts.mockResolvedValue([OLD]);
      const user = renderScreen();

      expect(await screen.findByText('Nenhuma conta por aqui')).toBeTruthy();
      expect(screen.queryByRole('region', { name: 'Patrimônio' })).toBeNull();
      expect(screen.getByText('Arquivadas (1)')).toBeTruthy();

      await user.click(screen.getAllByRole('button', { name: 'Nova conta' })[1]!);
      expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('carregando e erro não mostram número nenhum', async () => {
      service.listAccounts.mockRejectedValue(apiError(500));
      renderScreen();

      await screen.findByRole('alert');
      expect(screen.queryByRole('region', { name: 'Patrimônio' })).toBeNull();
      expect(screen.queryByText('Composição dos ativos')).toBeNull();
    });

    it('depois de criar uma conta, a lista é buscada de novo', async () => {
      service.createAccount.mockResolvedValue(CHECKING);
      const user = renderScreen();
      await screen.findByRole('region', { name: 'Patrimônio' });

      await user.click(screen.getByRole('button', { name: 'Nova conta' }));
      await user.type(dialog().getByLabelText('Nome'), 'Outra');
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      await waitFor(() => expect(service.listAccounts).toHaveBeenCalledTimes(2));
    });
  });
});
