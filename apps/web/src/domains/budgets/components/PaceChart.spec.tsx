// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PaceChart } from '@/domains/budgets/components/PaceChart';
import { buildProgressSummary } from '@/domains/budgets/utils/budget-progress';
import type { BudgetRow } from '@/domains/budgets/utils/budget-rows';
import { buildPaceChart } from '@/domains/budgets/utils/pace-chart';
import { category } from '@/shared/testing/fixtures';

const row: BudgetRow = {
  category: category({ id: 'home', name: 'Moradia' }),
  subtitle: '',
  amount: 300000,
  spent: 150000,
  committed: 20000,
  remaining: 130000,
  percent: 0.5,
  level: 'ok',
  history: [],
};
const summary = buildProgressSummary([row], { month: '2026-11', today: '2026-11-15' });
const chart = buildPaceChart(
  {
    daily: [
      { date: '2026-11-10', amount: 150000 },
      { date: '2026-11-25', amount: 20000 },
    ],
  },
  summary,
);

const text = (element: HTMLElement) => element.textContent?.replaceAll(' ', ' ');

function renderChart() {
  render(<PaceChart chart={chart} budgeted={300000} />);
  const area = screen.getByTestId('pace-chart-area');
  area.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 600, height: 220, right: 600, bottom: 220 }) as DOMRect;
  return area;
}

describe('PaceChart — hover', () => {
  it('não mostra nada até o mouse entrar', () => {
    renderChart();

    expect(screen.queryByTestId('pace-tooltip')).toBeNull();
  });

  it('mostra o dia, o gasto acumulado e o ritmo ideal do dia mais próximo', () => {
    const area = renderChart();

    fireEvent.pointerMove(area, { clientX: 200 });

    expect(text(screen.getByTestId('pace-tooltip'))).toBe(
      '10/11Gasto R$ 1.500,00Ritmo ideal R$ 1.000,00',
    );
  });

  it('marca hoje e, depois de hoje, soma o comprometido', () => {
    const area = renderChart();

    fireEvent.pointerMove(area, { clientX: 300 });
    expect(text(screen.getByTestId('pace-tooltip'))).toContain('hoje · 15/11');

    fireEvent.pointerMove(area, { clientX: 520 });
    expect(text(screen.getByTestId('pace-tooltip'))).toContain('Com o comprometido R$ 1.700,00');
  });

  it('some quando o mouse sai, e responde ao toque', () => {
    const area = renderChart();

    fireEvent.pointerDown(area, { clientX: 100 });
    expect(screen.getByTestId('pace-tooltip')).toBeTruthy();
    fireEvent.pointerLeave(area);
    expect(screen.queryByTestId('pace-tooltip')).toBeNull();
  });

  it('anima a entrada, menos para quem pede menos movimento', () => {
    const { container } = render(<PaceChart chart={chart} budgeted={300000} />);
    const svg = container.querySelector('svg')!;

    expect(svg.getAttribute('class')).toContain('animate-chart-reveal');
    expect(svg.getAttribute('class')).toContain('motion-reduce:animate-none');
  });
});
