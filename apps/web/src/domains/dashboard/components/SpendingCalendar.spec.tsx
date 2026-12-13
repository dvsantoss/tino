// @vitest-environment jsdom
import { addDays } from '@repo/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SpendingCalendar } from '@/domains/dashboard/components/SpendingCalendar';
import type { DashboardDaily } from '@/domains/dashboard/services/dashboard';

const NBSP = ' ';
const text = (element: Element | null) => (element?.textContent ?? '').replaceAll(NBSP, ' ');
const ACCOUNT = '0197a0b2-0000-7000-8000-000000000002';

// Exemplo do artboard: novembro de 2026, hoje 22/11, e uma despesa lançada para 28/11
const ARTBOARD = [
  6490, 3250, 11800, 4580, 165000, 8990, 21040, 0, 5670, 18600, 7430, 14250, 3890, 26500, 0, 9860,
  5420, 29800, 12170, 17640, 52000, 6860, 0, 0, 0, 0, 0, 9990,
];

function daily({
  month = '2026-11',
  today = '2026-11-22',
  length = 30,
  amounts = ARTBOARD,
  peak = { date: '2026-11-05', amount: 165000, description: 'aluguel' },
}: {
  month?: string;
  today?: string;
  length?: number;
  amounts?: number[];
  peak?: DashboardDaily['peak'];
} = {}): DashboardDaily {
  const first = `${month}-01`;
  const days = Array.from({ length }, (_, index) => ({
    date: addDays(first, index),
    amount: amounts[index] ?? 0,
  }));
  return { month, today, days, peak };
}

function query(overrides: Partial<UseQueryResult<DashboardDaily>> = {}) {
  return {
    data: daily(),
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as UseQueryResult<DashboardDaily>;
}

function renderWidget({ isDesktop = true, result = query() } = {}) {
  render(
    <SpendingCalendar
      query={result}
      accountIds={[ACCOUNT]}
      currentMonth="2026-12"
      isDesktop={isDesktop}
    />,
  );
  return screen.getByRole('region', { name: 'Gastos por dia' });
}

const cellOf = (widget: HTMLElement, label: string) =>
  within(widget).getByText(label).closest('[data-level]')!;

describe('SpendingCalendar', () => {
  it('desktop: média, cabeçalho, grade do mês, pico e legenda', () => {
    const widget = renderWidget();

    expect(text(widget)).toContain('Média R$ 196');
    expect(
      within(widget)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']);
    expect(within(widget).getAllByRole('row')).toHaveLength(6);
    expect(widget.querySelectorAll('[data-level]')).toHaveLength(30);
    expect(text(widget)).toContain('Pico: 05/11 · aluguel');
    expect(within(widget).getAllByTestId('calendar-legend-level')).toHaveLength(5);
  });

  it('pinta cada dia passado com o tom dele e deixa os futuros tracejados, sem tom', () => {
    const widget = renderWidget();

    expect(cellOf(widget, '5 de novembro, R$ 1.650,00').getAttribute('data-level')).toBe('4');
    expect(cellOf(widget, '8 de novembro, sem gastos').getAttribute('data-level')).toBe('0');
    const future = cellOf(widget, '23 de novembro, ainda vai chegar');
    expect(future.getAttribute('data-level')).toBe('future');
    expect(future.className).toContain('border-dashed');
  });

  it('só os dias com despesa são links, para o extrato do dia', () => {
    const widget = renderWidget();
    const links = within(widget).getAllByRole('link');

    // 20 dias passados com gasto e 1 futuro com despesa lançada
    expect(links).toHaveLength(21);
    expect(
      within(widget)
        .getByRole('link', { name: /^5 de novembro/ })
        .getAttribute('href'),
    ).toBe(`/transacoes?de=2026-11-05&ate=2026-11-05&conta=${ACCOUNT}&tipo=despesa`);
    expect(within(widget).getByRole('link', { name: /^28 de novembro/ }).textContent).toContain(
      'previsto',
    );
    expect(within(widget).queryByRole('link', { name: /^8 de novembro/ })).toBeNull();
  });

  it('desktop: o tooltip do dia traz a data e o valor', async () => {
    const widget = renderWidget();
    const link = within(widget).getByRole('link', { name: /^5 de novembro/ });

    await userEvent.hover(link);

    expect(text(link.closest('td')!.querySelector('[data-testid="calendar-tooltip"]'))).toBe(
      '05/11 · R$ 1.650,00',
    );
  });

  it('celular: "média", iniciais dos dias, pico e legenda, sem tooltip', () => {
    const widget = renderWidget({ isDesktop: false });

    expect(text(widget)).toContain('média R$ 196');
    expect(
      within(widget)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['D', 'S', 'T', 'Q', 'Q', 'S', 'S']);
    expect(text(widget)).toContain('Pico: 05/11 · aluguel');
    expect(within(widget).getAllByTestId('calendar-legend-level')).toHaveLength(5);
    expect(within(widget).queryAllByTestId('calendar-tooltip')).toHaveLength(0);
  });

  it('mês futuro: sem média nem pico, com os dias tracejados', () => {
    const widget = renderWidget({
      result: query({
        data: daily({ month: '2026-12', length: 31, amounts: [5000], peak: null }),
      }),
    });

    expect(text(widget)).not.toContain('Média');
    expect(text(widget)).not.toContain('Pico');
    expect(text(widget)).not.toContain('Nenhuma despesa');
    expect(
      [...widget.querySelectorAll('[data-level]')].every(
        (cell) => cell.getAttribute('data-level') === 'future',
      ),
    ).toBe(true);
  });

  it('mês sem despesas: a grade sem tom e a mensagem no lugar do pico', () => {
    const widget = renderWidget({ result: query({ data: daily({ amounts: [], peak: null }) }) });

    expect(text(widget)).toContain('Média R$ 0');
    expect(text(widget)).toContain('Nenhuma despesa em novembro.');
    expect(within(widget).queryAllByRole('link')).toHaveLength(0);
  });

  it('carregando', () => {
    const widget = renderWidget({ result: query({ data: undefined }) });

    expect(within(widget).getByRole('status').textContent).toBe('Carregando gastos por dia…');
  });

  it('erro com "Tentar de novo"', async () => {
    const refetch = vi.fn();
    const widget = renderWidget({ result: query({ data: undefined, isError: true, refetch }) });

    expect(within(widget).getByRole('alert').textContent).toContain(
      'Não foi possível carregar os gastos por dia.',
    );
    await userEvent.click(within(widget).getByRole('button', { name: 'Tentar de novo' }));
    expect(refetch).toHaveBeenCalled();
  });
});
