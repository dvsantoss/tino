// @vitest-environment jsdom
import type { UseQueryResult } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CategorySpending } from '@/domains/dashboard/components/CategorySpending';
import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';

const NBSP = '\u00a0';
const text = (element: Element | null) => (element?.textContent ?? '').replaceAll(NBSP, ' ');
const ACCOUNT = '0197a0b2-0000-7000-8000-000000000002';

// As 7 categorias do artboard, em novembro de 2026
const ARTBOARD: [string, string, number][] = [
  ['assin', 'Assinaturas', 18600],
  ['home', 'Moradia', 165000],
  ['other', 'Outros', 26000],
  ['food', 'Alimentação', 102040],
  ['leisure', 'Lazer', 41200],
  ['transport', 'Transporte', 48600],
  ['health', 'Saúde', 29800],
];

function trends(rows = ARTBOARD): DashboardTrends {
  return {
    month: '2026-11',
    today: '2026-11-22',
    months: [],
    categories: rows.map(([id, name]) => ({ id, name, color: '#6E7FD9' })),
    expenses: rows.map(([categoryId, , amount]) => ({ month: '2026-11', categoryId, amount })),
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

function renderWidget({ isDesktop = true, result = query(), accountIds = [ACCOUNT] } = {}) {
  render(
    <CategorySpending
      query={result}
      month="2026-11"
      accountIds={accountIds}
      currentMonth="2026-12"
      isDesktop={isDesktop}
    />,
  );
  return screen.getByRole('region', { name: 'Gastos por categoria' });
}

const rowNames = (widget: HTMLElement) =>
  within(widget)
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('link').getAttribute('aria-label')!.split(',')[0]);

describe('CategorySpending', () => {
  it('desktop: total, contagem, barra na ordem da lista e linhas com uma casa', () => {
    const widget = renderWidget();

    expect(text(widget)).toContain('R$ 4.312,40em 7 categorias');
    expect(rowNames(widget)).toEqual([
      'Moradia',
      'Alimentação',
      'Transporte',
      'Lazer',
      'Saúde',
      'Outros',
      'Assinaturas',
    ]);
    const bar = within(widget).getByRole('img', { name: 'Distribuição dos gastos por categoria' });
    const slices = within(bar).getAllByTestId('category-bar-slice');
    expect(slices).toHaveLength(7);
    expect(slices[0]!.style.width).toMatch(/^38\.26/);
    expect(slices[0]!.style.backgroundColor).toBe('rgb(110, 127, 217)');
    const home = within(widget).getByRole('link', {
      name: `Moradia, 38,3%, R$${NBSP}1.650,00`,
    });
    expect(home.getAttribute('href')).toBe(
      `/transacoes?de=2026-11-01&ate=2026-11-30&conta=${ACCOUNT}&categoria=home`,
    );
    expect(text(home)).toContain('Moradia38,3%R$ 1.650,00');
  });

  it('desktop: "Ver tudo" abre o extrato do mês só com despesas', () => {
    const widget = renderWidget({ accountIds: [] });

    expect(within(widget).getByRole('link', { name: 'Ver tudo →' }).getAttribute('href')).toBe(
      '/transacoes?de=2026-11-01&ate=2026-11-30&tipo=despesa',
    );
  });

  it('com uma categoria, diz "em 1 categoria"', () => {
    const widget = renderWidget({ result: query({ data: trends([ARTBOARD[1]!]) }) });

    expect(text(widget)).toContain('em 1 categoria');
    expect(text(widget)).not.toContain('categorias');
  });

  it('celular: total no cabeçalho, sem "Ver tudo", percentual inteiro e 5 linhas', async () => {
    const user = userEvent.setup();
    const widget = renderWidget({ isDesktop: false });

    expect(text(within(widget).getByRole('heading').parentElement)).toContain(
      'Gastos por categoriaR$ 4.312,40',
    );
    expect(within(widget).queryByRole('link', { name: 'Ver tudo →' })).toBeNull();
    expect(within(widget).getAllByTestId('category-bar-slice')).toHaveLength(7);
    expect(rowNames(widget)).toHaveLength(5);
    expect(
      within(widget).getByRole('link', { name: `Moradia, 38%, R$${NBSP}1.650,00` }),
    ).toBeTruthy();

    await user.click(within(widget).getByRole('button', { name: 'Mostrar mais 2' }));

    expect(rowNames(widget).slice(5)).toEqual(['Outros', 'Assinaturas']);
    expect(within(widget).queryByRole('button', { name: /Mostrar mais/ })).toBeNull();
  });

  it('celular: com 5 categorias ou menos, não há "Mostrar mais"', () => {
    const widget = renderWidget({
      isDesktop: false,
      result: query({ data: trends(ARTBOARD.slice(0, 5)) }),
    });

    expect(rowNames(widget)).toHaveLength(5);
    expect(within(widget).queryByRole('button')).toBeNull();
  });

  it.each([true, false])(
    'mês sem despesas: R$ 0,00 e a mensagem, sem barra nem lista (desktop: %s)',
    (isDesktop) => {
      const widget = renderWidget({ isDesktop, result: query({ data: trends([]) }) });

      expect(text(widget)).toContain('R$ 0,00');
      expect(text(widget)).toContain('Nenhuma despesa em novembro.');
      expect(within(widget).queryByRole('img')).toBeNull();
      expect(within(widget).queryByRole('list')).toBeNull();
    },
  );

  it('carregando mostra o aviso no espaço do widget', () => {
    const widget = renderWidget({ result: query({ data: undefined }) });

    expect(within(widget).getByRole('status').textContent).toBe('Carregando gastos por categoria…');
  });

  it('erro mostra a mensagem e tenta de novo', async () => {
    const user = userEvent.setup();
    const result = query({ data: undefined, isError: true });
    const widget = renderWidget({ result });

    expect(within(widget).getByRole('alert').textContent).toContain(
      'Não foi possível carregar os gastos por categoria.',
    );
    await user.click(within(widget).getByRole('button', { name: 'Tentar de novo' }));

    expect(result.refetch).toHaveBeenCalledOnce();
  });
});
