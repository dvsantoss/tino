// @vitest-environment jsdom
import { CATEGORY_COLORS } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CategoryDetail } from '@/domains/categories/components/CategoryDetail';
import type { Category, CategoryDetail as Detail } from '@/domains/categories/services/categories';

const service = vi.hoisted(() => ({ getCategoryDetail: vi.fn() }));

vi.mock('@/domains/categories/services/categories', () => service);

const NBSP = ' ';

const FOOD: Category = {
  id: 'food',
  parentId: null,
  name: 'Alimentação',
  type: 'EXPENSE',
  color: CATEGORY_COLORS.food,
  transactionCount: 40,
  monthCount: 19,
  monthTotal: 102040,
};

const MONTH_STARTS = [
  '2025-12-01',
  '2026-01-01',
  '2026-02-01',
  '2026-03-01',
  '2026-04-01',
  '2026-05-01',
  '2026-06-01',
  '2026-07-01',
  '2026-08-01',
  '2026-09-01',
  '2026-10-01',
  '2026-11-01',
];

function detail(overrides: Partial<Detail> = {}, totals?: number[]): Detail {
  const values = totals ?? [...Array<number>(10).fill(80000), 90450, 102040];
  return {
    id: 'food',
    month: '2026-11-01',
    months: MONTH_STARTS.map((month, index) => ({
      month,
      total: values[index] ?? 0,
      count: values[index] ? 4 : 0,
    })),
    typeMonthTotal: 430500,
    budget: 90000,
    subcategories: [
      { id: 'market', name: 'Mercado', total: 61230, count: 6 },
      { id: 'delivery', name: 'Delivery', total: 40810, count: 8 },
    ],
    places: [
      { description: 'Supermercado do bairro', count: 4, total: 49860, lastDate: '2026-11-28' },
      { description: 'Atacado', count: 1, total: 11370, lastDate: '2026-11-02' },
    ],
    ...overrides,
  };
}

function renderDetail(category: Category = FOOD) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = (shown: Category) => (
    <QueryClientProvider client={client}>
      <CategoryDetail category={shown} onEdit={onEdit} onDelete={onDelete} />
    </QueryClientProvider>
  );
  const { rerender } = render(tree(category));
  // Troca a categoria selecionada no mesmo painel, como a lista faz
  const select = (next: Category) => rerender(tree(next));
  return { onEdit, onDelete, select };
}

const panel = () => screen.getByRole('region', { name: /Detalhes de/ });

describe('CategoryDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-15T12:00:00-03:00') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('remonta as barras ao trocar de categoria, para a animação rodar de novo', async () => {
    service.getCategoryDetail.mockImplementation((id: string) => Promise.resolve(detail({ id })));
    const { select } = renderDetail();
    const currentBar = () => document.querySelector('[data-current]');

    await screen.findByRole('heading', { name: 'Últimos 12 meses' });
    select({ ...FOOD, id: 'leisure', name: 'Lazer' });
    await screen.findByRole('heading', { name: 'Últimos 12 meses' });
    const leisureBar = currentBar();
    expect(leisureBar?.className).toContain('animate-grow-y');

    // Volta para uma categoria já vista: os dados vêm do cache, sem passar pelo carregando
    select(FOOD);
    expect(screen.getByRole('region', { name: 'Detalhes de Alimentação' })).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();

    expect(currentBar()).not.toBeNull();
    expect(currentBar()).not.toBe(leisureBar);
  });

  it('mostra o cabeçalho na hora e o carregando nos blocos', () => {
    service.getCategoryDetail.mockReturnValue(new Promise(() => {}));
    renderDetail();

    expect(within(panel()).getByText('R$ 1.020,40')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Carregando detalhes…');
    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeTruthy();
  });

  it('mostra o erro e tenta de novo', async () => {
    service.getCategoryDetail.mockRejectedValueOnce(new Error('falhou'));
    service.getCategoryDetail.mockResolvedValueOnce(detail());
    renderDetail();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Não foi possível carregar os detalhes da categoria.');

    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('heading', { name: 'Últimos 12 meses' })).toBeTruthy();
    expect(service.getCategoryDetail).toHaveBeenCalledTimes(2);
  });

  it('mostra a variação e a participação na cor do resultado', async () => {
    service.getCategoryDetail.mockResolvedValue(detail());
    renderDetail();

    const trend = await screen.findByText(/vs outubro/);
    expect(trend.textContent).toContain('↑ 12,8% vs outubro · 23,7% dos seus gastos');
    expect(trend.className).toContain('text-alert');
  });

  it('mostra só a participação sem lançamento no mês anterior', async () => {
    service.getCategoryDetail.mockResolvedValue(detail({}, [...Array<number>(11).fill(0), 102040]));
    renderDetail();

    const trend = await screen.findByText(/dos seus gastos/);
    expect(trend.textContent).not.toContain('vs');
    expect(trend.className).toContain('text-muted');
  });

  it('fala em receitas numa categoria de receita', async () => {
    service.getCategoryDetail.mockResolvedValue(detail({ budget: null, typeMonthTotal: 204080 }));
    renderDetail({ ...FOOD, name: 'Salário', type: 'INCOME' });

    const trend = await screen.findByText(/das suas receitas/);
    expect(trend.textContent).toContain('50,0% das suas receitas');
    expect(trend.className).toContain('text-positive');
  });

  it('desenha 12 barras com o mês atual destacado, a média e o orçamento', async () => {
    service.getCategoryDetail.mockResolvedValue(detail());
    renderDetail();

    const chart = (await screen.findByRole('heading', { name: 'Últimos 12 meses' })).closest(
      'section',
    )!;
    expect(within(chart).getAllByRole('listitem')).toHaveLength(12);
    expect(chart.querySelectorAll('[data-current]')).toHaveLength(1);
    expect(chart.textContent).toContain(`orçamento R$${NBSP}900`);
    expect(chart.textContent).toMatch(/média R\$\s\d/);
    expect(within(chart).getByTestId('budget-line')).toBeTruthy();
  });

  it('não desenha a linha nem o texto do orçamento sem orçamento', async () => {
    service.getCategoryDetail.mockResolvedValue(detail({ budget: null }));
    renderDetail();

    const chart = (await screen.findByRole('heading', { name: 'Últimos 12 meses' })).closest(
      'section',
    )!;
    expect(chart.textContent).not.toContain('orçamento');
    expect(within(chart).queryByTestId('budget-line')).toBeNull();
  });

  it('lista as subcategorias e os maiores destinos', async () => {
    service.getCategoryDetail.mockResolvedValue(detail());
    renderDetail();

    const subcategories = (await screen.findByRole('heading', { name: 'Subcategorias' })).closest(
      'section',
    )!;
    expect(within(subcategories).getByText('Mercado')).toBeTruthy();
    expect(within(subcategories).getByText('R$ 612,30')).toBeTruthy();

    const places = screen.getByRole('heading', { name: 'Onde mais gastou' }).closest('section')!;
    expect(within(places).getAllByRole('listitem')).toHaveLength(2);
    expect(within(places).getByText('· 4 compras')).toBeTruthy();
    expect(within(places).getByText('· 1 compra')).toBeTruthy();
  });

  it('no mês vazio, esconde a variação e mostra o vazio dos destinos', async () => {
    service.getCategoryDetail.mockResolvedValue(
      detail({ places: [], subcategories: [], typeMonthTotal: 0 }, [
        ...Array<number>(11).fill(5000),
        0,
      ]),
    );
    renderDetail({ ...FOOD, monthTotal: 0 });

    expect(await screen.findByText('Nenhum lançamento em novembro.')).toBeTruthy();
    expect(screen.queryByText(/vs outubro/)).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Subcategorias' })).toBeNull();
  });

  it('no painel de uma subcategoria, não mostra subcategorias nem orçamento', async () => {
    service.getCategoryDetail.mockResolvedValue(detail({ budget: null, subcategories: [] }));
    renderDetail({ ...FOOD, id: 'market', name: 'Mercado', parentId: 'food' });

    expect(await screen.findByRole('heading', { name: 'Onde mais gastou' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Subcategorias' })).toBeNull();
    expect(screen.queryByTestId('budget-line')).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver transações' }).getAttribute('href')).toBe(
      '/transacoes?categoria=market',
    );
  });

  it('leva ao extrato filtrado e mantém Editar e Excluir', async () => {
    service.getCategoryDetail.mockResolvedValue(detail());
    const { onEdit, onDelete } = renderDetail();

    const link = screen.getByRole('link', { name: 'Ver transações' });
    expect(link.getAttribute('href')).toBe('/transacoes?categoria=food');

    await userEvent.click(screen.getByRole('button', { name: 'Editar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(onEdit).toHaveBeenCalledWith(FOOD);
    expect(onDelete).toHaveBeenCalledWith(FOOD);
  });

  it('mostra os detalhes do mês ao passar o mouse na barra e esconde ao sair', async () => {
    service.getCategoryDetail.mockResolvedValue(detail());
    renderDetail();

    const chart = (await screen.findByRole('heading', { name: 'Últimos 12 meses' })).closest(
      'section',
    )!;
    const current = within(chart).getAllByRole('listitem')[11]!;

    expect(current.textContent).toContain('113,4% do orçamento');
    expect(screen.queryByTestId('category-tooltip')).toBeNull();

    fireEvent.pointerEnter(current, { pointerType: 'mouse' });
    const tooltip = screen.getByTestId('category-tooltip');
    expect(tooltip.textContent).toContain('nov 2026');
    expect(tooltip.textContent).toContain('4 lançamentos');
    expect(tooltip.textContent).toContain('113,4% do orçamento');

    fireEvent.pointerLeave(current, { pointerType: 'mouse' });
    expect(screen.queryByTestId('category-tooltip')).toBeNull();
  });

  it('detalha a variação, a subcategoria e o destino no hover', async () => {
    service.getCategoryDetail.mockResolvedValue(detail());
    renderDetail();

    const trend = await screen.findByText(/vs outubro/);
    fireEvent.pointerEnter(trend, { pointerType: 'mouse' });
    expect(screen.getByTestId('category-tooltip').textContent).toContain(
      `outubro: R$${NBSP}904,50`,
    );
    fireEvent.pointerLeave(trend, { pointerType: 'mouse' });

    const market = screen.getByText('Mercado').closest('li')!;
    fireEvent.pointerEnter(market, { pointerType: 'mouse' });
    expect(screen.getByTestId('category-tooltip').textContent).toContain(
      '60,0% de Alimentação · 6 lançamentos',
    );
    fireEvent.pointerLeave(market, { pointerType: 'mouse' });

    const place = screen.getByText('Supermercado do bairro', { exact: false }).closest('li')!;
    fireEvent.pointerEnter(place, { pointerType: 'mouse' });
    expect(screen.getByTestId('category-tooltip').textContent).toContain(
      `R$${NBSP}124,65 por compra · última em 28 nov`,
    );
  });
});
