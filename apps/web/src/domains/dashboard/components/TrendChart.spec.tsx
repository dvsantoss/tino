// @vitest-environment jsdom
import type { UseQueryResult } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TrendChart } from '@/domains/dashboard/components/TrendChart';
import { TrendLegend } from '@/domains/dashboard/components/TrendLegend';
import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';
import type { TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';
import { buildTrendView } from '@/domains/dashboard/utils/trend-view';

const NBSP = ' ';
const text = (element: Element | null) => (element?.textContent ?? '').replaceAll(NBSP, ' ');

// Os 12 meses do artboard (dez/2025 a nov/2026), hoje = 22/11/2026
const INCOME = [5800, 5800, 5800, 6400, 5800, 6100, 5800, 6200, 5800, 6900, 5800, 6850];
const EXPENSE = [5150, 5250, 5250, 6680, 4620, 5350, 4900, 5100, 4300, 5600, 4550, 4312.4];
const KEYS = [
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
] as const;

function trends(overrides: Partial<DashboardTrends> = {}): DashboardTrends {
  return {
    month: '2026-11',
    today: '2026-11-22',
    months: KEYS.map((month, index) => ({
      month,
      income: Math.round(INCOME[index]! * 100),
      expense: Math.round(EXPENSE[index]! * 100),
      balance: index === 10 ? 1589295 : index === 11 ? 1843055 : 1200000 + index * 30000,
    })),
    categories: [
      { id: 'home', name: 'Moradia', color: '#6E7FD9' },
      { id: 'food', name: 'Alimentação', color: '#E0A44A' },
    ],
    expenses: [
      { month: '2026-11', categoryId: 'home', amount: 165000 },
      { month: '2026-11', categoryId: 'food', amount: 102040 },
      { month: '2026-10', categoryId: 'home', amount: 165000 },
    ],
    ...overrides,
  };
}

function query(overrides: Partial<UseQueryResult<DashboardTrends>> = {}) {
  return {
    data: trends(),
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as UseQueryResult<DashboardTrends>;
}

function renderChart(chart: TrendChartType, { isDesktop = true, data = trends() } = {}) {
  const view = buildTrendView(data, chart, isDesktop);
  render(<TrendChart query={query({ data })} view={view} chart={chart} isDesktop={isDesktop} />);
  const area = screen.getByTestId('trend-chart-area');
  area.getBoundingClientRect = () => ({ left: 0, width: 1200 }) as DOMRect;
  return area;
}

describe('TrendChart', () => {
  it('receitas × despesas: eixo, rótulos e o mês da tela destacado', () => {
    renderChart('income-expense');

    const chart = screen.getByTestId('trend-chart');
    expect(text(chart)).toContain('8k6k4k2k');
    expect(text(chart)).toContain('dezjanfevmarabrmaijunjulagosetoutnov 26');
    const columns = chart.querySelectorAll('[data-selected]');
    expect(columns).toHaveLength(1);
    expect(columns[0]!.className).toContain('bg-surface');
  });

  it('receitas × despesas: o tooltip mostra o mês apontado', () => {
    const area = renderChart('income-expense');

    fireEvent.pointerMove(area, { clientX: 1150 });

    expect(text(screen.getByTestId('trend-tooltip'))).toBe(
      'Novembro 2026ReceitasR$ 6.850,00DespesasR$ 4.312,40',
    );
    expect(screen.getByTestId('trend-guide')).toBeTruthy();
    fireEvent.pointerLeave(area);
    expect(screen.queryByTestId('trend-tooltip')).toBeNull();
    expect(screen.queryByTestId('trend-guide')).toBeNull();
  });

  it('receitas × despesas: mês sem lançamento fica sem barras e com R$ 0,00', () => {
    const data = trends();
    data.months[0] = { ...data.months[0]!, income: 0, expense: 0 };
    const area = renderChart('income-expense', { data });

    fireEvent.pointerMove(area, { clientX: 10 });

    expect(text(screen.getByTestId('trend-tooltip'))).toBe(
      'Dezembro 2025ReceitasR$ 0,00DespesasR$ 0,00',
    );
  });

  it('receitas × despesas: a tabela para leitor de tela tem os 12 meses', () => {
    renderChart('income-expense');

    const table = screen.getByRole('table', { name: 'Receitas e despesas por mês' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(13);
    expect(text(rows.at(-1)!)).toBe('Novembro 2026R$ 6.850,00R$ 4.312,40');
  });

  it('no celular, 6 meses sem eixo e sem ano no rótulo', () => {
    renderChart('income-expense', { isDesktop: false });

    const chart = screen.getByTestId('trend-chart');
    expect(text(chart)).toBe('junjulagosetoutnov');
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(7);
  });

  it('saldo: um ponto por mês até hoje, com "em 22/11" no mês atual', () => {
    const data = trends({ month: '2027-01' });
    data.months = [
      ...data.months.slice(2),
      { month: '2026-12', income: 0, expense: 0, balance: null },
      { month: '2027-01', income: 0, expense: 0, balance: null },
    ];
    const area = renderChart('balance', { data });

    expect(screen.getAllByTestId('balance-point')).toHaveLength(10);
    fireEvent.pointerMove(area, { clientX: 950 });
    // A guia e o ponto maior mostram qual mês o cartão descreve
    expect(screen.getByTestId('trend-guide').style.left).toMatch(/^79\.16/);
    const active = screen.getAllByTestId('balance-point').filter((point) => point.dataset.active);
    expect(active).toHaveLength(1);
    expect(active[0]!.className).toContain('size-3');
    expect(text(screen.getByTestId('trend-tooltip'))).toBe(
      'Novembro 2026 · em 22/11SaldoR$ 18.430,55',
    );
    const rows = within(
      screen.getByRole('table', { name: 'Saldo no fim de cada mês' }),
    ).getAllByRole('row');
    expect(text(rows.at(-1)!)).toBe('Janeiro 2027Sem saldo ainda');
  });

  it('saldo: negativo leva o eixo abaixo do zero', () => {
    const data = trends();
    data.months[3] = { ...data.months[3]!, balance: -250000 };
    renderChart('balance', { data });

    expect(text(screen.getByTestId('trend-chart'))).toMatch(/−\d/);
  });

  it('por categoria: barra empilhada e tooltip com as categorias, maior primeiro, e o total', () => {
    const area = renderChart('categories');

    expect(screen.getAllByTestId('category-segment')).toHaveLength(3);
    fireEvent.pointerMove(area, { clientX: 1150 });
    expect(text(screen.getByTestId('trend-tooltip'))).toBe(
      'Novembro 2026MoradiaR$ 1.650,00AlimentaçãoR$ 1.020,40TotalR$ 2.670,40',
    );
    const rows = within(
      screen.getByRole('table', { name: 'Despesas por categoria em cada mês' }),
    ).getAllByRole('row');
    expect(text(rows[0]!)).toBe('MêsMoradiaAlimentaçãoTotal');
    expect(text(rows.at(-1)!)).toBe('Novembro 2026R$ 1.650,00R$ 1.020,40R$ 2.670,40');
  });

  it('carregando e erro ficam no espaço do gráfico; "Tentar de novo" refaz a consulta', async () => {
    const { rerender } = render(
      <TrendChart
        query={query({ data: undefined })}
        view={null}
        chart="income-expense"
        isDesktop
      />,
    );
    expect(screen.getByRole('status').textContent).toBe('Carregando gráfico…');

    const failed = query({ data: undefined, isError: true });
    rerender(<TrendChart query={failed} view={null} chart="income-expense" isDesktop />);
    expect(text(screen.getByRole('alert'))).toContain('Não foi possível carregar o gráfico.');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(failed.refetch).toHaveBeenCalled();
  });
});

describe('TrendLegend', () => {
  it('receitas e despesas; nada no saldo; categorias com "Outras"', () => {
    const { rerender, container } = render(<TrendLegend chart="income-expense" series={[]} />);
    expect(text(container)).toBe('ReceitasDespesas');

    rerender(<TrendLegend chart="balance" series={[]} />);
    expect(container.textContent).toBe('');

    rerender(
      <TrendLegend
        chart="categories"
        series={[
          { id: 'home', name: 'Moradia', color: '#6E7FD9' },
          { id: 'others', name: 'Outras', color: null },
        ]}
      />,
    );
    expect(text(container)).toBe('MoradiaOutras');
    expect(container.querySelector('.bg-mist')).toBeTruthy();
  });
});
