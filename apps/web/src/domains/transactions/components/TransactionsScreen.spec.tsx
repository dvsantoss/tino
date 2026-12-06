// @vitest-environment jsdom
import { CATEGORY_COLORS } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TransactionsScreen } from '@/domains/transactions/components/TransactionsScreen';
import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';
import type {
  TransactionListItem,
  TransactionPage,
  TransactionsSummary,
} from '@/domains/transactions/services/transactions';
import {
  NewTransactionProvider,
  useNewTransaction,
} from '@/shared/components/layout/NewTransactionContext';

const service = vi.hoisted(() => ({
  listTransactions: vi.fn(),
  getTransactionsSummary: vi.fn(),
  createTransaction: vi.fn(),
}));
const media = vi.hoisted(() => ({ isDesktop: true }));

vi.mock('@/domains/transactions/services/transactions', () => service);
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => media.isDesktop }));

const NBSP = ' ';
const NOVEMBER = { start: '2026-11-01', end: '2026-11-30' };

function item(overrides: Partial<TransactionListItem> & Pick<TransactionListItem, 'id'>) {
  return {
    type: 'EXPENSE',
    amount: -6860,
    date: '2026-11-22',
    description: overrides.id,
    note: null,
    category: { label: 'Alimentação', color: CATEGORY_COLORS.food },
    account: { id: 'checking', name: 'Conta corrente' },
    toAccount: null,
    ...overrides,
  } satisfies TransactionListItem;
}

const MARKET = item({ id: 'market', description: 'Supermercado', note: 'Compra da semana' });
const FESTIVAL = item({
  id: 'festival',
  date: '2026-11-21',
  description: 'Ingresso festival',
  amount: -38000,
  category: { label: 'Lazer › Shows', color: CATEGORY_COLORS.leisure },
  account: { id: 'card', name: 'Cartão de crédito' },
});
const RESERVE = item({
  id: 'reserve',
  type: 'TRANSFER',
  date: '2026-11-16',
  description: 'Para reserva de emergência',
  amount: 150000,
  category: null,
  toAccount: { id: 'savings', name: 'Reserva' },
});
const FREELA = item({
  id: 'freela',
  type: 'INCOME',
  date: '2026-11-15',
  description: 'Freela',
  amount: 105000,
  category: { label: 'Receita extra', color: CATEGORY_COLORS.income },
});

const SUMMARY: TransactionsSummary = {
  income: 685000,
  expense: 431240,
  incomeCount: 2,
  expenseCount: 44,
  transferCount: 1,
  days: [
    { date: '2026-11-22', total: -6860 },
    { date: '2026-11-21', total: -38000 },
    { date: '2026-11-16', total: null },
    { date: '2026-11-15', total: 105000 },
  ],
};

function page(items: TransactionListItem[], nextOffset: number | null = null): TransactionPage {
  return { items, nextOffset };
}

function OpenState() {
  return <p>Modal {useNewTransaction().isOpen ? 'aberto' : 'fechado'}</p>;
}

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <NewTransactionProvider>
        <TransactionsScreen />
        <OpenState />
      </NewTransactionProvider>
    </QueryClientProvider>,
  );
  return { queryClient, user: userEvent.setup(), unmount: view.unmount };
}

describe('TransactionsScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-25T12:00:00-03:00') });
    media.isDesktop = true;
    service.listTransactions.mockResolvedValue(page([MARKET, FESTIVAL, RESERVE, FREELA]));
    service.getTransactionsSummary.mockResolvedValue(SUMMARY);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('busca o mês atual e mostra o resumo do período no desktop', async () => {
    renderScreen();

    const summary = await screen.findByRole('region', { name: 'Resumo' });
    expect(service.listTransactions).toHaveBeenCalledWith(NOVEMBER, 0);
    expect(service.getTransactionsSummary).toHaveBeenCalledWith(NOVEMBER);
    expect(screen.getByText('Novembro 2026')).toBeTruthy();
    expect(summary.textContent).toContain(`+R$${NBSP}6.850,00`);
    expect(within(summary).getByText('−R$ 4.312,40').className).toContain('text-alert');
    expect(summary.textContent).toContain(`R$${NBSP}2.537,60`);
    expect(summary.textContent).toContain('2 lançamentos');
    expect(summary.textContent).toContain('44 lançamentos');
    expect(summary.textContent).toContain('47 transações · 1 transferência');
  });

  it('pinta o Resultado de azul quando sobra, de vermelho quando falta e deixa neutro no zero', async () => {
    const resultFigure = async () =>
      within(await screen.findByRole('region', { name: 'Resumo' })).getByText(/^−?R\$/, {
        selector: 'div:last-child > span:nth-child(2)',
      });

    const positive = renderScreen();
    expect((await resultFigure()).className).toContain('text-surplus');
    positive.unmount();

    service.getTransactionsSummary.mockResolvedValue({ ...SUMMARY, income: 100000 });
    const negative = renderScreen();
    const negativeFigure = await resultFigure();
    expect(negativeFigure.textContent).toBe(`−R$${NBSP}3.312,40`);
    expect(negativeFigure.className).toContain('text-alert');
    negative.unmount();

    service.getTransactionsSummary.mockResolvedValue({ ...SUMMARY, income: 431240 });
    renderScreen();
    const zeroFigure = await resultFigure();
    expect(zeroFigure.className).not.toMatch(/text-(surplus|alert)/);
  });

  it('agrupa por dia, do mais recente ao mais antigo, com o total do dia', async () => {
    renderScreen();

    const headers = await screen.findAllByRole('columnheader', { name: /, \d+ nov$/ });
    expect(headers.map((header) => header.textContent)).toEqual([
      'Domingo, 22 nov',
      'Sábado, 21 nov',
      'Segunda, 16 nov',
      'Domingo, 15 nov',
    ]);
    const dayRow = (name: string) => screen.getByRole('columnheader', { name }).closest('tr')!;
    expect(dayRow('Domingo, 22 nov').textContent).toContain(`−R$${NBSP}68,60`);
    expect(dayRow('Segunda, 16 nov').textContent).toContain('—');
    expect(dayRow('Domingo, 15 nov').textContent).toContain(`+R$${NBSP}1.050,00`);
  });

  it('mostra nota, subcategoria, transferência e os tons dos valores', async () => {
    renderScreen();

    const market = (await screen.findByText('Supermercado')).closest('tr')!;
    expect(within(market).getByText('Compra da semana')).toBeTruthy();

    const festival = screen.getByText('Ingresso festival').closest('tr')!;
    expect(within(festival).getByText('Lazer › Shows')).toBeTruthy();
    expect(within(festival).getByText('Cartão de crédito')).toBeTruthy();

    const reserve = screen.getByText('Para reserva de emergência').closest('tr')!;
    expect(within(reserve).getByText('Transferência')).toBeTruthy();
    expect(within(reserve).getByText('Conta corrente → Reserva')).toBeTruthy();
    expect(within(reserve).getByText('⇄ R$ 1.500,00').className).toContain('text-muted');

    const freela = screen.getByText('Freela').closest('tr')!;
    expect(within(freela).getByText('+R$ 1.050,00').className).toContain('text-positive');
  });

  it('no celular mostra o resumo em reais inteiros e a lista com "Categoria · Conta"', async () => {
    media.isDesktop = false;
    renderScreen();

    const summary = await screen.findByRole('region', { name: 'Resumo' });
    expect(screen.getByText('Nov 2026')).toBeTruthy();
    expect(summary.textContent).toContain('+6.850');
    expect(within(summary).getByText('−4.312').className).toContain('text-alert');
    expect(summary.textContent).toContain('2.538');
    expect(summary.textContent).not.toContain('R$');
    expect(screen.queryByRole('table')).toBeNull();

    const day = screen.getByRole('region', { name: 'Segunda, 16 nov' });
    expect(within(day).getByRole('heading').textContent).toBe('Seg · 16 nov');
    expect(within(day).getByText('Transferência · Conta corrente → Reserva')).toBeTruthy();
    expect(within(day).queryByRole('link')).toBeNull();
    expect(
      within(screen.getByRole('region', { name: 'Sábado, 21 nov' })).getByText(
        'Lazer › Shows · Cartão de crédito',
      ),
    ).toBeTruthy();
  });

  it('"Carregar mais" acrescenta as linhas no dia certo e some no fim', async () => {
    const PADARIA = item({ id: 'padaria', date: '2026-11-21', description: 'Padaria' });
    service.listTransactions.mockImplementation((_period: unknown, offset: number) =>
      Promise.resolve(offset === 0 ? page([MARKET, FESTIVAL], 2) : page([PADARIA, FREELA])),
    );
    const { user } = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    await screen.findByText('Padaria');
    expect(service.listTransactions).toHaveBeenLastCalledWith(NOVEMBER, 2);
    const saturday = screen.getByRole('columnheader', { name: 'Sábado, 21 nov' }).closest('tbody')!;
    expect(within(saturday).getByText('Ingresso festival')).toBeTruthy();
    expect(within(saturday).getByText('Padaria')).toBeTruthy();
    expect(screen.getAllByRole('columnheader', { name: 'Sábado, 21 nov' })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
  });

  it('se "Carregar mais" falha, avisa e mantém a lista', async () => {
    service.listTransactions.mockImplementation((_period: unknown, offset: number) =>
      offset === 0 ? Promise.resolve(page([MARKET], 1)) : Promise.reject(new Error('rede')),
    );
    const { user } = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    expect(await screen.findByText('Não foi possível carregar mais transações.')).toBeTruthy();
    expect(screen.getByText('Supermercado')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeTruthy();
  });

  it('mostra o carregando enquanto busca', () => {
    service.listTransactions.mockReturnValue(new Promise(() => {}));
    renderScreen();

    expect(screen.getByText('Carregando transações…').getAttribute('role')).toBe('status');
  });

  it('no mês vazio, oferece lançar a primeira, também no celular', async () => {
    media.isDesktop = false;
    service.listTransactions.mockResolvedValue(page([]));
    service.getTransactionsSummary.mockResolvedValue({ ...SUMMARY, days: [] });
    const { user } = renderScreen();

    const message = await screen.findByText('Nenhuma transação em novembro.');
    // O botão da topbar também está no DOM, escondido por CSS no celular
    const emptyState = message.parentElement!;
    await user.click(within(emptyState).getByRole('button', { name: 'Nova transação' }));

    expect(screen.getByText('Modal aberto')).toBeTruthy();
  });

  it('na falha, mostra o erro e "Tentar de novo" refaz as duas consultas', async () => {
    service.getTransactionsSummary.mockRejectedValueOnce(new Error('rede'));
    const { user } = renderScreen();

    expect(
      (await screen.findByRole('alert')).textContent?.includes(
        'Não foi possível carregar as transações.',
      ),
    ).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    await screen.findByText('Supermercado');
    expect(service.getTransactionsSummary).toHaveBeenCalledTimes(2);
    expect(service.listTransactions).toHaveBeenCalledTimes(2);
  });

  it('atualiza lista e resumo quando uma transação nova invalida o extrato', async () => {
    const { queryClient } = renderScreen();
    await screen.findByText('Supermercado');

    const NEW = item({ id: 'new', date: '2026-11-25', description: 'Lanche' });
    service.listTransactions.mockResolvedValue(page([NEW, MARKET]));
    service.getTransactionsSummary.mockResolvedValue({
      ...SUMMARY,
      days: [{ date: '2026-11-25', total: -6860 }, ...SUMMARY.days],
    });
    await queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });

    await waitFor(() => expect(screen.getByText('Lanche')).toBeTruthy());
    expect(screen.getByRole('columnheader', { name: 'Quarta, 25 nov' })).toBeTruthy();
  });
});
