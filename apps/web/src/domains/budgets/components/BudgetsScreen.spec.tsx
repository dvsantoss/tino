// @vitest-environment jsdom
import { CATEGORY_COLORS } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BudgetsScreen } from '@/domains/budgets/components/BudgetsScreen';
import type { MonthBudgets } from '@/domains/budgets/services/budgets';
import { category } from '@/shared/testing/fixtures';

const service = vi.hoisted(() => ({
  getBudgets: vi.fn(),
  getBudgetMonths: vi.fn(),
  saveBudgets: vi.fn(),
  copyBudgets: vi.fn(),
}));
const categoriesService = vi.hoisted(() => ({ listCategories: vi.fn() }));
const media = vi.hoisted(() => ({ isDesktop: true }));
const navigation = vi.hoisted(() => ({ params: new URLSearchParams(), push: vi.fn() }));

vi.mock('@/domains/budgets/services/budgets', () => service);
vi.mock('@/domains/categories/services/categories', () => categoriesService);
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => media.isDesktop }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => ({ push: navigation.push, replace: vi.fn() }),
  usePathname: () => '/orcamentos',
}));

const NBSP = ' ';
const FOOD = category({ id: 'food', name: 'Alimentação' });
const MARKET = category({ id: 'market', name: 'Mercado', parentId: 'food' });
const HOUSING = category({ id: 'housing', name: 'Moradia', color: CATEGORY_COLORS.housing });
const LEISURE = category({ id: 'leisure', name: 'Lazer' });
const SALARY = category({ id: 'salary', name: 'Salário', type: 'INCOME' });

// Hoje é dezembro de 2026; o mês anterior é novembro
const BY_MONTH: Record<string, MonthBudgets['budgets']> = {
  '2026-12': [
    { categoryId: 'housing', amount: 170000 },
    { categoryId: 'food', amount: 90000 },
  ],
  '2026-11': [{ categoryId: 'food', amount: 80000 }],
};

function apiError(status: number, message = 'Erro'): AxiosError {
  const response = { status, data: { message } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <BudgetsScreen />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const dialog = () => within(screen.getByRole('dialog'));

// O foco vai para o primeiro campo um quadro depois de abrir: digitar antes perderia teclas
async function openEditForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Editar orçamento' }));
  await waitFor(() => expect(document.activeElement).toBe(dialog().getByLabelText('Moradia')));
}

describe('BudgetsScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T12:00:00Z') });
    media.isDesktop = true;
    navigation.params = new URLSearchParams();
    categoriesService.listCategories.mockResolvedValue([FOOD, MARKET, HOUSING, LEISURE, SALARY]);
    service.getBudgets.mockImplementation((month: string) =>
      Promise.resolve({ month, budgets: BY_MONTH[month] ?? [] }),
    );
    service.saveBudgets.mockImplementation((months: MonthBudgets[]) => Promise.resolve(months));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('mostra o mês, as categorias de despesa com o valor e o total', async () => {
    renderScreen();

    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row').slice(1, -1);
    expect(rows.map((row) => row.textContent)).toEqual([
      `MoradiaR$${NBSP}1.700,00`,
      `AlimentaçãoMercadoR$${NBSP}900,00`,
      'Lazersem orçamento definido—Definir orçamento',
    ]);
    expect(within(table).getByRole('row', { name: /Total orçado/ }).textContent).toContain(
      `R$${NBSP}2.600,00`,
    );
    expect(screen.getByText('dez 2026')).toBeTruthy();
    expect(screen.queryByText('Salário')).toBeNull();
    expect(service.getBudgets).toHaveBeenCalledWith('2026-12');
  });

  it('"Definir orçamento" abre o formulário no campo da categoria e salva o mês inteiro', async () => {
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Definir orçamento' }));
    const field = dialog().getByLabelText('Lazer');
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.type(field, '50000');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    await waitFor(() =>
      expect(service.saveBudgets).toHaveBeenCalledWith([
        {
          month: '2026-12',
          budgets: [
            { categoryId: 'housing', amount: 170000 },
            { categoryId: 'food', amount: 90000 },
            { categoryId: 'leisure', amount: 50000 },
          ],
        },
      ]),
    );
  });

  it('apagar o valor tira o orçamento da categoria', async () => {
    const user = renderScreen();

    await openEditForm(user);
    await user.clear(dialog().getByLabelText('Alimentação'));
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    await waitFor(() =>
      expect(service.saveBudgets).toHaveBeenCalledWith([
        { month: '2026-12', budgets: [{ categoryId: 'housing', amount: 170000 }] },
      ]),
    );
  });

  it('o valor ganha vírgula e milhar enquanto se digita', async () => {
    const user = renderScreen();

    await openEditForm(user);
    const field = dialog().getByLabelText<HTMLInputElement>('Lazer');
    await user.type(field, '123456');
    expect(field.value).toBe('1.234,56');
    await user.type(field, 'abc');
    expect(field.value).toBe('1.234,56');
  });

  it('o "+" soma R$ 10 a cada toque, também no campo vazio', async () => {
    const user = renderScreen();

    await openEditForm(user);
    const plus = dialog().getByRole('button', { name: 'Somar R$ 10 em Lazer' });
    await user.click(plus);
    await user.click(plus);
    await user.click(plus);
    expect(dialog().getByLabelText<HTMLInputElement>('Lazer').value).toBe('30,00');
    await user.click(dialog().getByRole('button', { name: 'Somar R$ 10 em Moradia' }));
    expect(dialog().getByLabelText<HTMLInputElement>('Moradia').value).toBe('1.710,00');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    await waitFor(() =>
      expect(service.saveBudgets).toHaveBeenCalledWith([
        {
          month: '2026-12',
          budgets: [
            { categoryId: 'housing', amount: 171000 },
            { categoryId: 'food', amount: 90000 },
            { categoryId: 'leisure', amount: 3000 },
          ],
        },
      ]),
    );
  });

  it('falha ao salvar mostra o erro sem perder o digitado', async () => {
    service.saveBudgets.mockRejectedValueOnce(apiError(500));
    const user = renderScreen();

    await openEditForm(user);
    const field = dialog().getByLabelText<HTMLInputElement>('Lazer');
    await user.type(field, '32100');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    expect((await dialog().findByRole('alert')).textContent).toBe(
      'Não foi possível salvar. Tente de novo.',
    );
    expect(field.value).toBe('321,00');
  });

  it('pergunta antes de descartar o que foi digitado', async () => {
    const user = renderScreen();

    await openEditForm(user);
    await user.type(dialog().getByLabelText('Lazer'), '10');
    await user.click(dialog().getByRole('button', { name: 'Fechar' }));

    expect(dialog().getByRole('group', { name: 'Descartar as alterações?' })).toBeTruthy();
    await user.click(dialog().getByRole('button', { name: 'Continuar editando' }));
    expect(dialog().getByLabelText<HTMLInputElement>('Lazer').value).toBe('0,10');
  });

  it('troca de mês pela URL', async () => {
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Próximo mês' }));
    expect(navigation.push).toHaveBeenCalledWith('/orcamentos?mes=2027-01', { scroll: false });
  });

  it('lê o mês da URL e mostra um mês sem orçamento com todas as linhas a definir', async () => {
    navigation.params = new URLSearchParams('mes=2027-02');
    renderScreen();

    expect(await screen.findAllByRole('button', { name: 'Definir orçamento' })).toHaveLength(3);
    expect(screen.getByText('fev 2027')).toBeTruthy();
    expect(service.getBudgets).toHaveBeenCalledWith('2027-02');
  });

  it('"Copiar do mês anterior" fica desabilitado sem orçamento no mês anterior', async () => {
    navigation.params = new URLSearchParams('mes=2026-11');
    renderScreen();

    await screen.findByRole('table');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Copiar do mês anterior' }).disabled,
    ).toBe(true);
  });

  it('"Copiar do mês anterior" fica habilitado com orçamento no mês anterior', async () => {
    renderScreen();

    await waitFor(() =>
      expect(
        screen.getByRole<HTMLButtonElement>('button', { name: 'Copiar do mês anterior' }).disabled,
      ).toBe(false),
    );
  });

  it('mostra erro com "Tentar de novo"', async () => {
    service.getBudgets.mockRejectedValue(apiError(500));
    const user = renderScreen();

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Não foi possível carregar os orçamentos.',
    );
    service.getBudgets.mockResolvedValue({ month: '2026-12', budgets: [] });
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('table')).toBeTruthy();
  });

  it('sem categorias de despesa, leva para Categorias', async () => {
    categoriesService.listCategories.mockResolvedValue([SALARY]);
    renderScreen();

    expect(
      (await screen.findByRole('link', { name: 'Criar categorias' })).getAttribute('href'),
    ).toBe('/categorias');
  });

  it('no celular mostra a lista, o mês abaixo da topbar e o "Editar"', async () => {
    media.isDesktop = false;
    renderScreen();

    expect((await screen.findByRole('list')).textContent).toContain('Moradia');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeTruthy();
  });
});
