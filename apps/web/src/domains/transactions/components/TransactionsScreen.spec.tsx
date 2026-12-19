// @vitest-environment jsdom
import { CATEGORY_COLORS } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SEARCH_DELAY_MS } from '@/domains/transactions/components/SearchField';
import { DETAIL_MESSAGES } from '@/domains/transactions/components/TransactionDetail';
import { TransactionsScreen } from '@/domains/transactions/components/TransactionsScreen';
import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';
import type {
  TransactionListItem,
  TransactionPage,
  TransactionsSummary,
} from '@/domains/transactions/services/transactions';
import { defaultFilters } from '@/domains/transactions/utils/statement-filters';
import {
  NewTransactionProvider,
  useNewTransaction,
} from '@/shared/components/layout/NewTransactionContext';
import { account, category, transactionDetail, transferDetail } from '@/shared/testing/fixtures';

const service = vi.hoisted(() => ({
  listTransactions: vi.fn(),
  getTransactionsSummary: vi.fn(),
  createTransaction: vi.fn(),
  getTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}));
const media = vi.hoisted(() => ({ isDesktop: true }));
const navigation = vi.hoisted(() => ({
  params: new URLSearchParams(),
  push: vi.fn(),
  replace: vi.fn(),
}));
const imports = vi.hoisted(() => ({
  checkDuplicates: vi.fn(),
  createImport: vi.fn(),
  getImportBatch: vi.fn(),
  undoImport: vi.fn(),
}));
const options = vi.hoisted(() => ({
  listAccounts: vi.fn(),
  listCategories: vi.fn(),
  listTags: vi.fn(),
}));

vi.mock('@/domains/transactions/services/transactions', () => service);
vi.mock('@/domains/imports/services/imports', () => imports);
vi.mock('@/domains/accounts/services/accounts', () => ({ listAccounts: options.listAccounts }));
vi.mock('@/domains/categories/services/categories', () => ({
  listCategories: options.listCategories,
}));
vi.mock('@/domains/tags/services/tags', () => ({ listTags: options.listTags }));
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => media.isDesktop }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
  usePathname: () => '/transacoes',
}));

const CHECKING_ID = '0192f2c0-0000-7000-8000-000000000001';
const NUBANK = account({ id: CHECKING_ID, name: 'Nubank' });

const NBSP = ' ';
const NOVEMBER = { start: '2026-11-01', end: '2026-11-30' };
const NOVEMBER_FILTERS = defaultFilters(NOVEMBER);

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
    tags: [],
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
    navigation.params = new URLSearchParams();
    options.listAccounts.mockResolvedValue([NUBANK]);
    options.listCategories.mockResolvedValue([category({ id: 'food', name: 'Alimentação' })]);
    options.listTags.mockResolvedValue([]);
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
    expect(service.listTransactions).toHaveBeenCalledWith(NOVEMBER_FILTERS, 0);
    expect(service.getTransactionsSummary).toHaveBeenCalledWith(NOVEMBER_FILTERS);
    expect(screen.getByText('Novembro 2026')).toBeTruthy();
    expect(summary.textContent).toContain(`+R$${NBSP}6.850,00`);
    expect(within(summary).getByText('−R$ 4.312,40').className).not.toContain('text-alert');
    expect(summary.textContent).toContain(`R$${NBSP}2.537,60`);
    expect(summary.textContent).toContain('2 lançamentos');
    expect(summary.textContent).toContain('44 lançamentos');
    expect(summary.textContent).toContain('47 transações · 1 transferência');
  });

  it('deixa o Resultado em tinta, positivo ou negativo, como no artboard', async () => {
    const resultFigure = async () =>
      within(await screen.findByRole('region', { name: 'Resumo' })).getByText(/^−?R\$/, {
        selector: 'div:last-child > span:nth-child(2)',
      });

    const positive = renderScreen();
    expect((await resultFigure()).className).not.toMatch(/text-(positive|alert)/);
    positive.unmount();

    service.getTransactionsSummary.mockResolvedValue({ ...SUMMARY, income: 100000 });
    renderScreen();
    const negativeFigure = await resultFigure();
    expect(negativeFigure.textContent).toBe(`−R$${NBSP}3.312,40`);
    expect(negativeFigure.className).not.toMatch(/text-(positive|alert)/);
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

  it('mostra as tags na linha, no desktop e no celular, e a transferência uma vez', async () => {
    const tags = (...names: string[]) => names.map((name) => ({ id: name, name }));
    service.listTransactions.mockResolvedValue(
      page([
        { ...MARKET, tags: tags('casa', 'namorada', 'viagem', 'trabalho') },
        { ...RESERVE, tags: tags('viagem') },
      ]),
    );
    const { unmount } = renderScreen();

    const market = (await screen.findByText('Supermercado')).closest('tr')!;
    expect(within(market).getByText('#casa #namorada #viagem +1')).toBeTruthy();
    const reserve = screen.getByText('Para reserva de emergência').closest('tr')!;
    expect(within(reserve).getAllByText('#viagem')).toHaveLength(1);
    unmount();

    media.isDesktop = false;
    renderScreen();
    const day = await screen.findByRole('region', { name: 'Segunda, 16 nov' });
    expect(within(day).getByText('#viagem')).toBeTruthy();
  });

  it('no celular mostra o resumo em reais inteiros e a lista com "Categoria · Conta"', async () => {
    media.isDesktop = false;
    renderScreen();

    const summary = await screen.findByRole('region', { name: 'Resumo' });
    expect(screen.getByText('Nov 2026')).toBeTruthy();
    expect(summary.textContent).toContain('+6.850');
    expect(within(summary).getByText('−4.312').className).not.toContain('text-alert');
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
    expect(service.listTransactions).toHaveBeenLastCalledWith(NOVEMBER_FILTERS, 2);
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
    options.listAccounts.mockResolvedValue([{ ...NUBANK, lastTransactionDate: '2026-10-02' }]);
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
  describe('busca e filtros', () => {
    it('lê os filtros da URL e manda para as duas consultas', async () => {
      navigation.params = new URLSearchParams(
        `busca=mercado&conta=${CHECKING_ID}&tipo=despesa&min=50&de=2026-10-01&ate=2026-10-31`,
      );
      renderScreen();

      await screen.findByText('Supermercado');
      const filters = {
        ...NOVEMBER_FILTERS,
        period: { start: '2026-10-01', end: '2026-10-31' },
        search: 'mercado',
        accountIds: [CHECKING_ID],
        types: ['EXPENSE'],
        minAmount: 5000,
      };
      expect(service.listTransactions).toHaveBeenCalledWith(filters, 0);
      expect(service.getTransactionsSummary).toHaveBeenCalledWith(filters);
      expect(screen.getByLabelText<HTMLInputElement>('Buscar transações').value).toBe('mercado');
      expect(screen.getByText('Outubro 2026')).toBeTruthy();
      expect(await screen.findByText('Conta: Nubank')).toBeTruthy();
      expect(screen.getByText('Tipo: Despesa')).toBeTruthy();
      expect(screen.getByText('Valor: a partir de R$ 50')).toBeTruthy();
      expect(screen.getByRole('button', { name: '+ Categoria' })).toBeTruthy();
    });

    it('no mês atual sem filtros, o período não tem "×" nem "Limpar filtros"', async () => {
      renderScreen();

      await screen.findByText('Supermercado');
      expect(screen.queryByRole('button', { name: 'Voltar ao mês atual' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
    });

    it('o "×" remove só aquele filtro e o período volta ao mês atual', async () => {
      navigation.params = new URLSearchParams(
        `conta=${CHECKING_ID}&tipo=receita&de=2026-10-01&ate=2026-10-31`,
      );
      const { user } = renderScreen();

      await user.click(await screen.findByRole('button', { name: 'Remover filtro de conta' }));
      expect(navigation.push).toHaveBeenLastCalledWith(
        '/transacoes?de=2026-10-01&ate=2026-10-31&tipo=receita',
        { scroll: false },
      );

      await user.click(screen.getByRole('button', { name: 'Voltar ao mês atual' }));
      expect(navigation.push).toHaveBeenLastCalledWith(
        `/transacoes?conta=${CHECKING_ID}&tipo=receita`,
        { scroll: false },
      );
    });

    it('"Limpar filtros" volta à URL limpa', async () => {
      navigation.params = new URLSearchParams('busca=mercado&tipo=receita');
      const { user } = renderScreen();

      await user.click(await screen.findByRole('button', { name: 'Limpar filtros' }));

      expect(navigation.push).toHaveBeenLastCalledWith('/transacoes', { scroll: false });
    });

    it('busca depois da pausa na digitação, sem criar passo no histórico', async () => {
      const { user } = renderScreen();
      await screen.findByText('Supermercado');

      await user.type(screen.getByLabelText('Buscar transações'), 'café');

      expect(navigation.replace).not.toHaveBeenCalled();
      await waitFor(
        () =>
          expect(navigation.replace).toHaveBeenCalledWith('/transacoes?busca=caf%C3%A9', {
            scroll: false,
          }),
        { timeout: SEARCH_DELAY_MS * 4 },
      );
      expect(navigation.replace).toHaveBeenCalledTimes(1);
      expect(navigation.push).not.toHaveBeenCalled();
    });

    it('o chip abre o modal e "Aplicar" leva o filtro para a URL', async () => {
      const { user } = renderScreen();

      await user.click(await screen.findByRole('button', { name: '+ Tipo' }));
      await user.click(screen.getByLabelText('Despesa'));
      await user.click(screen.getAllByRole('button', { name: 'Aplicar' }).at(-1)!);

      expect(navigation.push).toHaveBeenLastCalledWith('/transacoes?tipo=despesa', {
        scroll: false,
      });
    });

    it('sem resultado com filtros, oferece limpar em vez de lançar', async () => {
      navigation.params = new URLSearchParams('busca=nada');
      service.listTransactions.mockResolvedValue(page([]));
      service.getTransactionsSummary.mockResolvedValue({ ...SUMMARY, days: [] });
      const { user } = renderScreen();

      const message = await screen.findByText('Nenhuma transação encontrada.');
      await user.click(
        within(message.parentElement!).getByRole('button', { name: 'Limpar filtros' }),
      );

      expect(navigation.push).toHaveBeenLastCalledWith('/transacoes', { scroll: false });
    });

    it('lê a tag da URL, mostra o chip e ignora tag desconhecida', async () => {
      const TRIP = '0192f2c0-0000-7000-8000-0000000000aa';
      const UNKNOWN = '0192f2c0-0000-7000-8000-0000000000bb';
      options.listTags.mockResolvedValue([{ id: TRIP, name: 'viagem', transactionCount: 2 }]);
      navigation.params = new URLSearchParams(`tag=${TRIP},${UNKNOWN}`);
      renderScreen();

      await screen.findByText('Supermercado');
      expect(service.listTransactions).toHaveBeenCalledWith(
        { ...NOVEMBER_FILTERS, tagIds: [TRIP, UNKNOWN] },
        0,
      );
      expect(await screen.findByText('Tag: #viagem')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Remover filtro de tag' })).toBeTruthy();
    });

    it('no desktop, "+ Tag" fica depois de "+ Valor"; sem tag conhecida, não há chip aplicado', async () => {
      navigation.params = new URLSearchParams('tag=0192f2c0-0000-7000-8000-0000000000bb');
      renderScreen();

      await screen.findByText('Supermercado');
      const chips = screen
        .getAllByRole('button')
        .map((button) => button.textContent)
        .filter((text) => text?.startsWith('+ '));
      expect(chips.slice(-2)).toEqual(['+ Valor', '+ Tag']);
    });

    it('no celular, o botão "Filtros" abre o modal e os chips não têm "+ Valor" nem "+ Tag"', async () => {
      media.isDesktop = false;
      const { user } = renderScreen();

      await screen.findByText('Supermercado');
      expect(screen.getByRole('button', { name: '+ Conta' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: '+ Valor' })).toBeNull();
      expect(screen.queryByRole('button', { name: '+ Tag' })).toBeNull();

      await user.click(screen.getByRole('button', { name: 'Filtros' }));
      expect(screen.getByRole('heading', { name: 'Filtros' })).toBeTruthy();
      expect(screen.getByLabelText('De (R$)')).toBeTruthy();
    });
  });

  describe('detalhe da transação', () => {
    const DETAIL_ID = '0192f2c0-0000-7000-8000-0000000000aa';
    const DETAIL = transactionDetail({
      id: DETAIL_ID,
      description: 'Ingresso festival',
      account: { id: CHECKING_ID, name: 'Nubank', archived: false },
      category: { id: 'food', label: 'Alimentação', color: CATEGORY_COLORS.food },
    });

    function rowButton(name: string) {
      return screen.getByRole('button', { name });
    }

    it('clicar numa despesa ou receita abre o detalhe pela URL', async () => {
      const { user } = renderScreen();
      await screen.findByText('Supermercado');

      await user.click(rowButton('Ingresso festival'));

      expect(navigation.push).toHaveBeenLastCalledWith('/transacoes?transacao=festival', {
        scroll: false,
      });
    });

    it('clicar numa transferência abre o detalhe pela URL', async () => {
      const { user } = renderScreen();

      await user.click(await screen.findByRole('button', { name: 'Para reserva de emergência' }));

      expect(navigation.push).toHaveBeenLastCalledWith('/transacoes?transacao=reserve', {
        scroll: false,
      });
    });

    it('com uma transferência na URL, mostra De e Para, sem tipo nem histórico', async () => {
      const transferId = '0192f2c0-0000-7000-8000-0000000000bb';
      navigation.params = new URLSearchParams(`transacao=${transferId}`);
      service.getTransaction.mockResolvedValue(transferDetail({ id: transferId }));
      service.listTransactions.mockResolvedValue(page([{ ...RESERVE, id: transferId }, MARKET]));
      renderScreen();

      const panel = await screen.findByRole('complementary', { name: 'Detalhes da transação' });
      expect(await within(panel).findByDisplayValue('Reserva do mês')).toBeTruthy();
      expect(within(panel).getByLabelText<HTMLSelectElement>('De').value).toBe('checking');
      expect(within(panel).getByLabelText<HTMLSelectElement>('Para').value).toBe('reserve');
      expect(within(panel).getByText('⇄ R$')).toBeTruthy();
      expect(within(panel).queryByRole('group', { name: 'Tipo' })).toBeNull();
      expect(within(panel).queryByLabelText('Categoria')).toBeNull();
      expect(within(panel).queryByText(/Histórico em/)).toBeNull();
      expect(
        rowButton('Para reserva de emergência').closest('tr')?.getAttribute('aria-current'),
      ).toBe('true');
    });

    it('com a transação na URL, abre o painel ao lado e destaca a linha', async () => {
      navigation.params = new URLSearchParams(`transacao=${DETAIL_ID}`);
      service.getTransaction.mockResolvedValue(DETAIL);
      service.listTransactions.mockResolvedValue(page([item({ id: DETAIL_ID }), MARKET]));
      renderScreen();

      const panel = await screen.findByRole('complementary', { name: 'Detalhes da transação' });
      expect(await within(panel).findByDisplayValue('Ingresso festival')).toBeTruthy();
      expect(service.getTransaction).toHaveBeenCalledWith(DETAIL_ID);
      expect(rowButton(DETAIL_ID).closest('tr')?.getAttribute('aria-current')).toBe('true');
      expect(rowButton('Supermercado').closest('tr')?.getAttribute('aria-current')).toBeNull();
    });

    it('trocar um filtro mantém o detalhe aberto', async () => {
      navigation.params = new URLSearchParams(`transacao=${DETAIL_ID}`);
      service.getTransaction.mockResolvedValue(DETAIL);
      const { user } = renderScreen();
      await screen.findByDisplayValue('Ingresso festival');

      await user.click(screen.getByRole('button', { name: '+ Tipo' }));
      await user.click(screen.getByLabelText('Receita', { selector: 'input[type="checkbox"]' }));
      await user.click(screen.getAllByRole('button', { name: 'Aplicar' }).at(-1)!);

      expect(navigation.push).toHaveBeenLastCalledWith(
        `/transacoes?tipo=receita&transacao=${DETAIL_ID}`,
        { scroll: false },
      );
    });

    it('"×" e Esc fecham sem empilhar no histórico', async () => {
      navigation.params = new URLSearchParams(`transacao=${DETAIL_ID}`);
      service.getTransaction.mockResolvedValue(DETAIL);
      const { user } = renderScreen();
      await screen.findByDisplayValue('Ingresso festival');

      await user.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
      expect(navigation.replace).toHaveBeenLastCalledWith('/transacoes', { scroll: false });

      navigation.replace.mockClear();
      await user.keyboard('{Escape}');
      expect(navigation.replace).toHaveBeenLastCalledWith('/transacoes', { scroll: false });
    });

    it('com alteração pendente, abrir outra linha pergunta antes de descartar', async () => {
      navigation.params = new URLSearchParams(`transacao=${DETAIL_ID}`);
      service.getTransaction.mockResolvedValue(DETAIL);
      const { user } = renderScreen();
      await screen.findByDisplayValue('Ingresso festival');

      await user.type(screen.getByLabelText('Nota'), 'Anotando');
      await user.click(rowButton('Supermercado'));

      expect(screen.getByText(DETAIL_MESSAGES.confirmDiscard)).toBeTruthy();
      expect(navigation.replace).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Descartar' }));
      expect(navigation.replace).toHaveBeenLastCalledWith('/transacoes?transacao=market', {
        scroll: false,
      });
    });

    it('transação inexistente ou de outro usuário (404) tira o parâmetro sem erro', async () => {
      navigation.params = new URLSearchParams(`busca=mercado&transacao=${DETAIL_ID}`);
      service.getTransaction.mockRejectedValue(
        new AxiosError('404', '404', undefined, undefined, {
          status: 404,
          data: { message: 'Transação não encontrada.' },
        } as AxiosResponse),
      );
      renderScreen();

      await waitFor(() =>
        expect(navigation.replace).toHaveBeenLastCalledWith('/transacoes?busca=mercado', {
          scroll: false,
        }),
      );
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('id malformado na URL é ignorado', async () => {
      navigation.params = new URLSearchParams('transacao=abc');
      renderScreen();
      await screen.findByText('Supermercado');

      expect(screen.queryByRole('complementary')).toBeNull();
      expect(service.getTransaction).not.toHaveBeenCalled();
    });

    it('excluir fecha o detalhe', async () => {
      navigation.params = new URLSearchParams(`transacao=${DETAIL_ID}`);
      service.getTransaction.mockResolvedValue(DETAIL);
      service.deleteTransaction.mockResolvedValue(undefined);
      const { user } = renderScreen();
      await screen.findByDisplayValue('Ingresso festival');

      await user.click(screen.getByRole('button', { name: 'Excluir' }));
      const confirmation = screen.getByRole('group', { name: DETAIL_MESSAGES.confirmDelete });
      await user.click(within(confirmation).getByRole('button', { name: 'Excluir' }));

      await waitFor(() =>
        expect(navigation.replace).toHaveBeenLastCalledWith('/transacoes', { scroll: false }),
      );
      expect(service.deleteTransaction).toHaveBeenCalledWith(DETAIL_ID);
    });

    it('no celular, a linha é um botão e o detalhe abre em tela cheia', async () => {
      media.isDesktop = false;
      navigation.params = new URLSearchParams(`transacao=${DETAIL_ID}`);
      service.getTransaction.mockResolvedValue(DETAIL);
      renderScreen();

      expect(await screen.findByRole('heading', { name: 'Transação' })).toBeTruthy();
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.queryByRole('complementary')).toBeNull();
      expect(await screen.findByRole('button', { name: /Supermercado/ })).toBeTruthy();
    });
  });

  describe('importação', () => {
    const BATCH_ID = '0192f2c0-0000-7000-8000-0000000000b1';
    const BATCH = {
      id: BATCH_ID,
      fileName: 'nov.csv',
      account: { id: CHECKING_ID, name: 'Nubank' },
      transactionCount: 3,
      remainingCount: 3,
      firstDate: '2026-10-05',
      lastDate: '2026-11-20',
      createdAt: '2026-11-25T12:00:00.000Z',
    };

    function openDialog() {
      return document.querySelector('dialog[open]');
    }

    it('sem nenhuma transação, oferece importar um CSV, que abre o modal', async () => {
      service.listTransactions.mockResolvedValue(page([]));
      service.getTransactionsSummary.mockResolvedValue({ ...SUMMARY, days: [] });
      const { user } = renderScreen();

      expect(await screen.findByRole('heading', { name: 'Ainda sem transações?' })).toBeTruthy();
      expect(screen.queryByText('Nenhuma transação em novembro.')).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Importe um CSV' }));

      expect(openDialog()?.textContent).toContain('Escolha a conta para continuar');
    });

    it('"Importar" na topbar abre o modal na etapa 1', async () => {
      const { user } = renderScreen();
      await screen.findByText('Supermercado');

      // Desktop e celular: os dois botões estão no DOM, um escondido por CSS
      await user.click(screen.getAllByRole('button', { name: 'Importar' })[0]!);

      expect(openDialog()?.querySelector('[aria-current="step"]')?.textContent).toContain(
        'Arquivo',
      );
    });

    it('filtra pelo lote da URL, com o chip, e o "×" volta ao mês atual sem o lote', async () => {
      navigation.params = new URLSearchParams(
        `de=2026-10-05&ate=2026-11-20&importacao=${BATCH_ID}`,
      );
      imports.getImportBatch.mockResolvedValue(BATCH);
      const { user } = renderScreen();

      expect(await screen.findByText('Importação: nov.csv')).toBeTruthy();
      expect(service.listTransactions).toHaveBeenCalledWith(
        expect.objectContaining({
          importBatchId: BATCH_ID,
          period: { start: '2026-10-05', end: '2026-11-20' },
        }),
        0,
      );
      await user.click(screen.getByRole('button', { name: 'Remover filtro de importação' }));

      expect(navigation.push).toHaveBeenCalledWith('/transacoes', { scroll: false });
    });

    it('lote inexistente sai da URL calado', async () => {
      navigation.params = new URLSearchParams(`importacao=${BATCH_ID}`);
      imports.getImportBatch.mockRejectedValue(
        new AxiosError('404', '404', undefined, undefined, {
          status: 404,
          data: { message: 'Importação não encontrada.' },
        } as AxiosResponse),
      );
      renderScreen();

      await waitFor(() =>
        expect(navigation.replace).toHaveBeenCalledWith('/transacoes', { scroll: false }),
      );
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('desfaz o lote pelo chip, com confirmação no modal, e tira o lote da URL', async () => {
      navigation.params = new URLSearchParams(`importacao=${BATCH_ID}`);
      imports.getImportBatch.mockResolvedValue(BATCH);
      imports.undoImport.mockResolvedValue({ removedCount: 3, initialBalance: 0 });
      const { user } = renderScreen();

      await screen.findByText('Importação: nov.csv');
      await user.click(screen.getByRole('button', { name: 'Desfazer importação' }));
      const dialog = openDialog() as HTMLElement;
      expect(dialog.textContent).toContain('Desfazer a importação de 3 transações?');
      await user.click(within(dialog).getByRole('button', { name: 'Desfazer importação' }));

      expect(await within(dialog).findByText('Importação desfeita')).toBeTruthy();
      expect(imports.undoImport).toHaveBeenCalledWith(BATCH_ID, expect.anything());
      expect(navigation.replace).toHaveBeenCalledWith('/transacoes', { scroll: false });
    });
  });
});
