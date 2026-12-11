// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HistoryBars } from '@/domains/budgets/components/HistoryBars';
import { buildHistoryBars } from '@/domains/budgets/utils/history-bars';

const bars = buildHistoryBars(
  [
    { month: '2026-10', spent: 80000, budget: null },
    { month: '2026-11', spent: 102040, budget: 90000 },
  ],
  'alert',
);

const text = (element: HTMLElement) => element.textContent?.replaceAll(' ', ' ');
const columns = () => [
  ...screen.getByTestId('history-bars').querySelectorAll<HTMLElement>('[data-tone]'),
];

describe('HistoryBars — hover', () => {
  it('mostra o mês com o gasto e o orçamento daquele mês', () => {
    render(<HistoryBars bars={bars} />);

    fireEvent.pointerEnter(columns()[1]!);

    expect(text(screen.getByTestId('history-tooltip'))).toBe('nov 2026R$ 1.020,40 de R$ 900,00');
  });

  it('diz quando o mês não tinha orçamento e esmaece os outros meses', () => {
    render(<HistoryBars bars={bars} />);

    fireEvent.pointerEnter(columns()[0]!);

    expect(text(screen.getByTestId('history-tooltip'))).toBe('out 2026R$ 800,00 · sem orçamento');
    expect(columns()[1]!.firstElementChild!.className).toContain('opacity-40');
    expect(columns()[0]!.firstElementChild!.className).not.toContain('opacity-40');
  });

  it('some quando o mouse sai', () => {
    render(<HistoryBars bars={bars} />);

    fireEvent.pointerEnter(columns()[0]!);
    fireEvent.pointerLeave(screen.getByTestId('history-bars'));

    expect(screen.queryByTestId('history-tooltip')).toBeNull();
  });
});
