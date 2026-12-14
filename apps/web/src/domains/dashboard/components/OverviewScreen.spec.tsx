// @vitest-environment jsdom
import { shiftMonthKey } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OverviewScreen } from '@/domains/dashboard/components/OverviewScreen';
import type {
  DashboardAccounts,
  DashboardDaily,
  DashboardFlow,
  DashboardOverview,
  DashboardRecent,
  DashboardTrends,
} from '@/domains/dashboard/services/dashboard';
import { invalidateTransactionQueries } from '@/domains/transactions/hooks/useCreateTransaction';
import {
  NewTransactionProvider,
  useNewTransaction,
} from '@/shared/components/layout/NewTransactionContext';
import { account, category } from '@/shared/testing/fixtures';

const dashboardService = vi.hoisted(() => ({
  getDashboardOverview: vi.fn(),
  getDashboardTrends: vi.fn(),
  getDashboardDaily: vi.fn(),
  getDashboardFlow: vi.fn(),
  getDashboardAccounts: vi.fn(),
  getDashboardRecent: vi.fn(),
}));
const accountsService = vi.hoisted(() => ({ listAccounts: vi.fn() }));
const categoriesService = vi.hoisted(() => ({ listCategories: vi.fn() }));
const budgetsService = vi.hoisted(() => ({ getBudgets: vi.fn(), getBudgetProgress: vi.fn() }));
const media = vi.hoisted(() => ({ isDesktop: true }));
const navigation = vi.hoisted(() => ({
  params: new URLSearchParams(),
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('@/domains/dashboard/services/dashboard', () => dashboardService);
vi.mock('@/domains/accounts/services/accounts', () => accountsService);
vi.mock('@/domains/categories/services/categories', () => categoriesService);
vi.mock('@/domains/budgets/services/budgets', () => budgetsService);
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => media.isDesktop }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
  usePathname: () => '/',
}));

const NBSP = '\u00a0';
const CHECKING = account({ id: '0193b3c4-0000-7000-8000-000000000001', name: 'Conta corrente' });
const WALLET = account({ id: '0193b3c4-0000-7000-8000-000000000002', name: 'Carteira' });
const ARCHIVED = account({
  id: '0193b3c4-0000-7000-8000-000000000003',
  name: 'Antiga',
  archived: true,
});
const FOOD = category({ id: 'food', name: 'Alimentação' });

// Hoje é 22/11/2026, como no artboard
function overview(overrides: Partial<DashboardOverview> = {}): DashboardOverview {
  return {
    month: '2026-11',
    today: '2026-11-22',
    accountIds: [CHECKING.id, WALLET.id],
    filtered: false,
    hasTransactions: true,
    balance: { start: 1589295, end: 1843055, endDate: '2026-11-22' },
    income: 685000,
    expense: 431240,
    history: [
      ...['05', '06', '07', '08', '09'].map((month) => ({
        month: `2026-${month}`,
        income: 100000,
        expense: 76000,
      })),
      { month: '2026-10', income: 580000, expense: 454890 },
    ],
    ...overrides,
  };
}

// 12 meses de receitas e despesas, com o mês da tela igual à faixa
function daily(): DashboardDaily {
  return {
    month: '2026-11',
    today: '2026-11-22',
    days: Array.from({ length: 30 }, (_, index) => ({
      date: `2026-11-${String(index + 1).padStart(2, '0')}`,
      amount: index === 4 ? 165000 : 0,
    })),
    peak: { date: '2026-11-05', amount: 165000, description: 'Aluguel' },
  };
}

function flow(): DashboardFlow {
  return {
    month: '2026-11',
    income: [{ id: 'salary', name: 'Salário', color: '#17794A', amount: 685000 }],
    expenses: [{ id: 'food', name: 'Alimentação', color: '#E0A44A', amount: 431240 }],
    subcategoryExpenses: [{ id: 'food', name: 'Alimentação', color: '#E0A44A', amount: 431240 }],
  };
}

function balances(): DashboardAccounts {
  return {
    month: '2026-11',
    endDate: '2026-11-22',
    accounts: [
      { id: CHECKING.id, name: 'Conta corrente', type: 'CHECKING', balance: 1809030 },
      { id: WALLET.id, name: 'Carteira', type: 'CASH', balance: 34025 },
    ],
  };
}

function recent(): DashboardRecent {
  return {
    month: '2026-11',
    today: '2026-11-22',
    items: [
      {
        id: 'market',
        type: 'EXPENSE',
        amount: -6860,
        date: '2026-11-22',
        description: 'Supermercado',
        note: null,
        category: { label: 'Alimentação', color: '#E0A44A' },
        account: { id: CHECKING.id, name: 'Conta corrente' },
        tags: [],
        toAccount: null,
      },
    ],
  };
}

function trends(): DashboardTrends {
  return {
    month: '2026-11',
    today: '2026-11-22',
    months: Array.from({ length: 12 }, (_, index) => ({
      month: shiftMonthKey('2026-11', index - 11),
      income: index === 11 ? 685000 : 580000,
      expense: index === 11 ? 431240 : 455000,
      balance: index === 11 ? 1843055 : 1500000,
    })),
    categories: [],
    expenses: [],
  };
}

const text = (element: Element | null) => (element?.textContent ?? '').replaceAll(NBSP, ' ');

function OpenState() {
  return <p>Modal {useNewTransaction().isOpen ? 'aberto' : 'fechado'}</p>;
}

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <NewTransactionProvider>
        <OverviewScreen />
        <OpenState />
      </NewTransactionProvider>
    </QueryClientProvider>,
  );
  return { queryClient, user: userEvent.setup() };
}

describe('OverviewScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-22T12:00:00-03:00') });
    media.isDesktop = true;
    navigation.params = new URLSearchParams();
    dashboardService.getDashboardOverview.mockResolvedValue(overview());
    dashboardService.getDashboardTrends.mockResolvedValue(trends());
    dashboardService.getDashboardDaily.mockResolvedValue(daily());
    dashboardService.getDashboardFlow.mockResolvedValue(flow());
    dashboardService.getDashboardAccounts.mockResolvedValue(balances());
    dashboardService.getDashboardRecent.mockResolvedValue(recent());
    accountsService.listAccounts.mockResolvedValue([CHECKING, WALLET, ARCHIVED]);
    categoriesService.listCategories.mockResolvedValue([FOOD]);
    budgetsService.getBudgets.mockImplementation((month: string) =>
      Promise.resolve({ month, budgets: [{ categoryId: 'food', amount: 500000 }] }),
    );
    budgetsService.getBudgetProgress.mockImplementation((month: string) =>
      Promise.resolve({
        month,
        today: '2026-11-22',
        categories: [{ categoryId: 'food', spent: 400000, committed: 0, history: [] }],
        daily: [],
        commitments: [],
        nextMonthCommitted: 0,
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('mostra o saldo com a variação e a faixa do mês atual, com todas as contas', async () => {
    renderScreen();

    const balance = await screen.findByRole('region', { name: 'Saldo' });
    expect(text(balance)).toBe(
      'Saldo total · 2 contasR$18.430,55↑ Subiu R$ 2.537,60 (16,0%) desde 1º de novembro',
    );
    const stats = screen.getByRole('region', { name: 'Resumo de novembro' });
    expect(text(stats)).toBe(
      [
        'ReceitasR$ 6.850,00↑ Subiu 18,1% vs outubro',
        'DespesasR$ 4.312,40↓ Caiu 5,2% vs outubro',
        'Taxa de poupança37,0%Média dos últimos 6 meses: 23,6%',
        'Livre para gastarR$ 1.000,00Até 30/11 · cerca de R$ 111 por dia',
      ].join(''),
    );
    expect(within(stats).getByText(/18,1%/).className).toContain('text-positive');
    expect(within(stats).getByText(/5,2%/).className).toContain('text-positive');
    expect(dashboardService.getDashboardOverview).toHaveBeenCalledWith({
      month: '2026-11',
      accountIds: [],
    });
    expect(screen.getByRole('button', { name: 'Período: Novembro 2026' }).textContent).toBe(
      '1 – 30 nov 2026',
    );
    expect(screen.getByRole('button', { name: 'Contas: Todas as contas' })).toBeTruthy();
  });

  it('no celular, mostra a grade curta sem centavos nos fluxos', async () => {
    media.isDesktop = false;
    renderScreen();

    const stats = await screen.findByRole('region', { name: 'Resumo de novembro' });
    expect(text(stats)).toBe(
      [
        'ReceitasR$ 6.850↑ Subiu 18,1%',
        'DespesasR$ 4.312↓ Caiu 5,2%',
        'Poupança37,0%média 23,6%',
        'Livre para gastarR$ 1.000,00~R$ 111/dia até 30/11',
      ].join(''),
    );
    expect(screen.getByRole('button', { name: 'Período: Novembro 2026' }).textContent).toBe(
      'Novembro 2026',
    );
  });

  it('sem orçamento no mês, o livre leva para criar o orçamento', async () => {
    budgetsService.getBudgets.mockImplementation((month: string) =>
      Promise.resolve({ month, budgets: [] }),
    );
    renderScreen();

    const link = await screen.findByRole('link', { name: 'Criar orçamento →' });
    expect(link.getAttribute('href')).toBe('/orcamentos?mes=2026-11');
    expect(screen.getByText('Sem orçamento')).toBeTruthy();
  });

  it('sem receitas no mês anterior, a comparação diz isso; sem receitas no mês, a taxa é "—"', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(
      overview({
        income: 0,
        history: overview().history.map((item) => ({ ...item, income: 0 })),
      }),
    );
    renderScreen();

    const stats = await screen.findByRole('region', { name: 'Resumo de novembro' });
    expect(text(stats)).toContain('Sem receitas em outubro');
    expect(text(stats)).toContain('Taxa de poupança—');
    expect(text(stats)).not.toContain('Média');
  });

  it('escolher outro mês no período muda a URL', async () => {
    const { user } = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Período: Novembro 2026' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'novembro 2026' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    await user.click(dialog.getByRole('button', { name: 'outubro 2026' }));

    expect(navigation.push).toHaveBeenCalledWith('/?mes=2026-10', { scroll: false });
  });

  it('o filtro lista só as contas ativas e grava as escolhidas na URL', async () => {
    const { user } = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Contas: Todas as contas' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.queryByLabelText('Antiga')).toBeNull();
    await user.click(dialog.getByLabelText('Carteira'));
    await user.click(dialog.getAllByRole('button', { name: 'Aplicar' }).at(-1)!);

    expect(navigation.push).toHaveBeenCalledWith(`/?conta=${WALLET.id}`, { scroll: false });
  });

  it('com contas na URL, busca só elas e mostra o nome no botão', async () => {
    navigation.params = new URLSearchParams(`mes=2026-10&conta=${WALLET.id}`);
    dashboardService.getDashboardOverview.mockResolvedValue(
      overview({ month: '2026-10', accountIds: [WALLET.id], filtered: true }),
    );
    renderScreen();

    expect(await screen.findByRole('button', { name: 'Contas: Carteira' })).toBeTruthy();
    expect(dashboardService.getDashboardOverview).toHaveBeenCalledWith({
      month: '2026-10',
      accountIds: [WALLET.id],
    });
    expect(text(screen.getByRole('region', { name: 'Saldo' }))).toContain('Saldo total · 1 conta');
    expect(text(screen.getByRole('region', { name: 'Saldo' }))).toContain('em outubro');
  });

  it('sem conta ativa, convida a criar a primeira', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ accountIds: [] }));
    renderScreen();

    expect(await screen.findByText('Comece criando uma conta')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ir para Contas' }).getAttribute('href')).toBe(
      '/contas',
    );
    expect(screen.queryByRole('region', { name: 'Saldo' })).toBeNull();
  });

  it('sem nenhuma transação, mostra o saldo e o convite para lançar', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ hasTransactions: false }));
    const { user } = renderScreen();

    expect(await screen.findByText('Nenhuma transação ainda')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Saldo' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Resumo de novembro' })).toBeNull();
    await user.click(screen.getAllByRole('button', { name: 'Nova transação' }).at(-1)!);

    expect(screen.getByText('Modal aberto')).toBeTruthy();
  });

  it('mostra o erro sem números e tenta de novo', async () => {
    dashboardService.getDashboardOverview.mockRejectedValueOnce(new Error('falhou'));
    const { user } = renderScreen();

    expect(await screen.findByText('Não foi possível carregar a visão geral.')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Saldo' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('region', { name: 'Saldo' })).toBeTruthy();
  });

  it('lançar uma transação recarrega a visão geral', async () => {
    const { queryClient } = renderScreen();
    await screen.findByRole('region', { name: 'Saldo' });

    await invalidateTransactionQueries(queryClient);

    await waitFor(() => expect(dashboardService.getDashboardOverview).toHaveBeenCalledTimes(2));
  });

  it('ao lado do saldo, o seletor e o gráfico de receitas × despesas dos 12 meses', async () => {
    renderScreen();

    const hero = await screen.findByRole('region', { name: 'Saldo e fluxo mensal' });
    const selector = within(hero).getByRole('group', { name: 'Tipo de gráfico' });
    const buttons = within(selector).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Receitas × despesas',
      'Saldo',
      'Por categoria',
    ]);
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    const table = await within(hero).findByRole('table', { name: 'Receitas e despesas por mês' });
    expect(text(within(table).getAllByRole('row').at(-1)!)).toBe(
      'Novembro 2026R$ 6.850,00R$ 4.312,40',
    );
    expect(dashboardService.getDashboardTrends).toHaveBeenCalledWith({
      month: '2026-11',
      accountIds: [],
    });
  });

  it('trocar o tipo de gráfico grava na URL sem empilhar no histórico', async () => {
    const { user } = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Saldo' }));

    expect(navigation.replace).toHaveBeenCalledWith('/?grafico=saldo', { scroll: false });
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it('com o tipo na URL, mostra o gráfico dele e o mantém ao trocar o mês', async () => {
    navigation.params = new URLSearchParams('grafico=saldo');
    const { user } = renderScreen();

    expect(
      (await screen.findByRole('button', { name: 'Saldo' })).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(await screen.findByRole('table', { name: 'Saldo no fim de cada mês' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Período: Novembro 2026' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'outubro 2026' }),
    );

    expect(navigation.push).toHaveBeenCalledWith('/?mes=2026-10&grafico=saldo', { scroll: false });
  });

  it('erro no gráfico fica no espaço dele, com o saldo e a faixa na tela', async () => {
    dashboardService.getDashboardTrends.mockRejectedValueOnce(new Error('falhou'));
    const { user } = renderScreen();

    expect(await screen.findByText('Não foi possível carregar o gráfico.')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Saldo' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Resumo de novembro' })).toBeTruthy();
    // Gráfico e gastos por categoria leem a mesma consulta: os dois mostram o erro
    const retries = screen.getAllByRole('button', { name: 'Tentar de novo' });
    expect(retries).toHaveLength(2);
    await user.click(retries[0]!);

    expect(await screen.findByRole('table', { name: 'Receitas e despesas por mês' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Gastos por categoria' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('sem nenhuma transação, não mostra o seletor nem o gráfico', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ hasTransactions: false }));
    renderScreen();

    expect(await screen.findByText('Nenhuma transação ainda')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Tipo de gráfico' })).toBeNull();
    expect(screen.queryByTestId('trend-chart')).toBeNull();
  });

  it('no celular, o gráfico fica numa seção entre o saldo e a faixa', async () => {
    media.isDesktop = false;
    renderScreen();

    const section = await screen.findByRole('region', { name: 'Receitas e despesas' });
    expect(within(section).getByRole('group', { name: 'Tipo de gráfico' })).toBeTruthy();
    const order = [
      screen.getByRole('region', { name: 'Saldo' }),
      section,
      screen.getByRole('region', { name: 'Resumo de novembro' }),
    ];
    expect(
      order[0]!.compareDocumentPosition(order[1]!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      order[1]!.compareDocumentPosition(order[2]!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('lançar uma transação recarrega o gráfico', async () => {
    const { queryClient } = renderScreen();
    await screen.findByRole('table', { name: 'Receitas e despesas por mês' });

    await invalidateTransactionQueries(queryClient);

    await waitFor(() => expect(dashboardService.getDashboardTrends).toHaveBeenCalledTimes(2));
  });

  it('abaixo da faixa, os gastos por categoria do mês, com links para o extrato', async () => {
    dashboardService.getDashboardTrends.mockResolvedValue({
      ...trends(),
      categories: [
        { id: 'home', name: 'Moradia', color: '#6E7FD9' },
        { id: 'food', name: 'Alimentação', color: '#E0A44A' },
      ],
      expenses: [
        { month: '2026-11', categoryId: 'food', amount: 102040 },
        { month: '2026-11', categoryId: 'home', amount: 165000 },
        { month: '2026-10', categoryId: 'home', amount: 99900 },
      ],
    });
    navigation.params = new URLSearchParams(`conta=${WALLET.id}`);
    dashboardService.getDashboardOverview.mockResolvedValue(
      overview({ accountIds: [WALLET.id], filtered: true }),
    );
    renderScreen();

    const widget = await screen.findByRole('region', { name: 'Gastos por categoria' });
    expect(
      screen.getByRole('region', { name: 'Resumo de novembro' }).compareDocumentPosition(widget) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(text(widget)).toContain('R$ 2.670,40em 2 categorias');
    const home = within(widget).getByRole('link', { name: `Moradia, 61,8%, R$${NBSP}1.650,00` });
    expect(home.getAttribute('href')).toBe(`/transacoes?conta=${WALLET.id}&categoria=home`);
    expect(within(widget).getByRole('link', { name: 'Ver tudo →' }).getAttribute('href')).toBe(
      `/transacoes?conta=${WALLET.id}&tipo=despesa`,
    );
  });

  it('nos estados vazios, não mostra os gastos por categoria', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ hasTransactions: false }));
    renderScreen();
    expect(await screen.findByText('Nenhuma transação ainda')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Gastos por categoria' })).toBeNull();

    cleanup();
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ accountIds: [] }));
    renderScreen();
    expect(await screen.findByText('Comece criando uma conta')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Gastos por categoria' })).toBeNull();
  });

  it('depois dos gastos por categoria, o calendário do mês e das contas da tela', async () => {
    navigation.params = new URLSearchParams(`conta=${WALLET.id}`);
    dashboardService.getDashboardOverview.mockResolvedValue(
      overview({ accountIds: [WALLET.id], filtered: true }),
    );
    renderScreen();

    const calendar = await screen.findByRole('region', { name: 'Gastos por dia' });
    expect(
      screen
        .getByRole('region', { name: 'Gastos por categoria' })
        .compareDocumentPosition(calendar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(dashboardService.getDashboardDaily).toHaveBeenCalledWith({
      month: '2026-11',
      accountIds: [WALLET.id],
    });
    expect(await within(calendar).findByText('Pico: 05/11 · Aluguel')).toBeTruthy();
    expect(
      within(calendar)
        .getByRole('link', { name: /^5 de novembro/ })
        .getAttribute('href'),
    ).toBe(`/transacoes?de=2026-11-05&ate=2026-11-05&conta=${WALLET.id}&tipo=despesa`);
  });

  it('lançar uma transação recarrega o calendário', async () => {
    const { queryClient } = renderScreen();
    await screen.findByText('Pico: 05/11 · Aluguel');

    await invalidateTransactionQueries(queryClient);

    await waitFor(() => expect(dashboardService.getDashboardDaily).toHaveBeenCalledTimes(2));
  });

  it('nos estados vazios, não mostra o calendário', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ hasTransactions: false }));
    renderScreen();
    expect(await screen.findByText('Nenhuma transação ainda')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Gastos por dia' })).toBeNull();

    cleanup();
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ accountIds: [] }));
    renderScreen();
    expect(await screen.findByText('Comece criando uma conta')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Gastos por dia' })).toBeNull();
  });

  it('no desktop, o Sankey vem depois do calendário, com o mês e as contas da tela', async () => {
    navigation.params = new URLSearchParams(`conta=${WALLET.id}`);
    dashboardService.getDashboardOverview.mockResolvedValue(
      overview({ accountIds: [WALLET.id], filtered: true }),
    );
    renderScreen();

    const sankey = await screen.findByRole('region', { name: 'Para onde foi o dinheiro' });
    expect(
      screen.getByRole('region', { name: 'Gastos por dia' }).compareDocumentPosition(sankey) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(dashboardService.getDashboardFlow).toHaveBeenCalledWith({
      month: '2026-11',
      accountIds: [WALLET.id],
    });
    expect(await within(sankey).findByText('Sobrou · R$ 2.538')).toBeTruthy();
  });

  it('no celular, não mostra o Sankey nem chama a rota', async () => {
    media.isDesktop = false;
    renderScreen();

    expect(await screen.findByRole('region', { name: 'Gastos por categoria' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Para onde foi o dinheiro' })).toBeNull();
    expect(dashboardService.getDashboardFlow).not.toHaveBeenCalled();
  });

  it('lançar uma transação recarrega o Sankey', async () => {
    const { queryClient } = renderScreen();
    await screen.findByText('Sobrou · R$ 2.538');

    await invalidateTransactionQueries(queryClient);

    await waitFor(() => expect(dashboardService.getDashboardFlow).toHaveBeenCalledTimes(2));
  });

  it('nos estados vazios, não mostra o Sankey', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ hasTransactions: false }));
    renderScreen();
    expect(await screen.findByText('Nenhuma transação ainda')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Para onde foi o dinheiro' })).toBeNull();

    cleanup();
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ accountIds: [] }));
    renderScreen();
    expect(await screen.findByText('Comece criando uma conta')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Para onde foi o dinheiro' })).toBeNull();
  });

  it('no desktop, saldo por conta e últimas transações vêm depois do Sankey, nessa ordem', async () => {
    navigation.params = new URLSearchParams(`conta=${WALLET.id}`);
    dashboardService.getDashboardOverview.mockResolvedValue(
      overview({ accountIds: [WALLET.id], filtered: true }),
    );
    renderScreen();

    const recentWidget = await screen.findByRole('region', { name: 'Últimas transações' });
    const balancesWidget = screen.getByRole('region', { name: 'Saldo por conta' });
    const sankey = screen.getByRole('region', { name: 'Para onde foi o dinheiro' });
    expect(
      sankey.compareDocumentPosition(balancesWidget) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      balancesWidget.compareDocumentPosition(recentWidget) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    for (const service of [
      dashboardService.getDashboardAccounts,
      dashboardService.getDashboardRecent,
    ]) {
      expect(service).toHaveBeenCalledWith({ month: '2026-11', accountIds: [WALLET.id] });
    }
    expect(await within(recentWidget).findByText('Supermercado')).toBeTruthy();
    expect(await within(balancesWidget).findByText(/Carteira/)).toBeTruthy();
  });

  it('trocar o mês pede os dois widgets do mês novo', async () => {
    navigation.params = new URLSearchParams('mes=2026-10');
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ month: '2026-10' }));
    renderScreen();

    await screen.findByRole('region', { name: 'Últimas transações' });
    expect(dashboardService.getDashboardAccounts).toHaveBeenCalledWith({
      month: '2026-10',
      accountIds: [],
    });
    expect(dashboardService.getDashboardRecent).toHaveBeenCalledWith({
      month: '2026-10',
      accountIds: [],
    });
  });

  it('no celular, saldo por conta e depois as últimas transações, a última seção', async () => {
    media.isDesktop = false;
    renderScreen();

    const recentWidget = await screen.findByRole('region', { name: 'Últimas transações' });
    const balancesWidget = screen.getByRole('region', { name: 'Saldo por conta' });
    expect(
      balancesWidget.compareDocumentPosition(recentWidget) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const regions = screen.getAllByRole('region');
    expect(regions.at(-1)).toBe(recentWidget);
    expect(within(recentWidget).getByRole('link', { name: 'Ver todas →' })).toBeTruthy();
  });

  it('lançar uma transação recarrega os dois widgets', async () => {
    const { queryClient } = renderScreen();
    await screen.findByRole('region', { name: 'Últimas transações' });

    await invalidateTransactionQueries(queryClient);

    await waitFor(() => {
      expect(dashboardService.getDashboardRecent).toHaveBeenCalledTimes(2);
      expect(dashboardService.getDashboardAccounts).toHaveBeenCalledTimes(2);
    });
  });

  it('sem transações, mostra só o saldo por conta; sem contas, nenhum dos dois', async () => {
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ hasTransactions: false }));
    renderScreen();
    expect(await screen.findByText('Nenhuma transação ainda')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Saldo por conta' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Últimas transações' })).toBeNull();

    cleanup();
    dashboardService.getDashboardOverview.mockResolvedValue(overview({ accountIds: [] }));
    renderScreen();
    expect(await screen.findByText('Comece criando uma conta')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Saldo por conta' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Últimas transações' })).toBeNull();
  });
});
