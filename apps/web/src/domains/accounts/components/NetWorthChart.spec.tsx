// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { NetWorthChart } from '@/domains/accounts/components/NetWorthChart';
import type { NetWorthPoint } from '@/domains/accounts/services/accounts';

const POINTS: NetWorthPoint[] = Array.from({ length: 12 }, (_, index) => ({
  date: `2026-${String(index + 1).padStart(2, '0')}-28`,
  amount: 1000 + index * 100,
}));

describe('NetWorthChart', () => {
  it('é decorativo, com a linha, a área e 3 linhas de grade', () => {
    const { container } = render(<NetWorthChart points={POINTS} />);

    expect(screen.getByTestId('net-worth-chart').getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('svg path')).toHaveLength(2);
    expect(container.querySelectorAll('.border-dashed')).toHaveLength(3);
  });

  it('mostra o mês de cada um dos 12 pontos', () => {
    render(<NetWorthChart points={POINTS} />);

    const labels = [
      'jan',
      'fev',
      'mar',
      'abr',
      'mai',
      'jun',
      'jul',
      'ago',
      'set',
      'out',
      'nov',
      'dez',
    ];
    for (const label of labels) expect(screen.getByText(label)).toBeTruthy();
  });

  it('no celular, esconde um rótulo sim e um não, mantendo o último', () => {
    render(<NetWorthChart points={POINTS} />);

    const hidden = ['jan', 'mar', 'mai', 'jul', 'set', 'nov'];
    for (const label of hidden) {
      expect(screen.getByText(label).className).toContain('max-md:invisible');
    }
    expect(screen.getByText('dez').className).not.toContain('max-md:invisible');
    expect(screen.getByText('fev').className).not.toContain('max-md:invisible');
  });
});

describe('NetWorthChart — tooltip', () => {
  function renderWithWidth(points: NetWorthPoint[] = POINTS) {
    render(<NetWorthChart points={points} />);
    const area = screen.getByTestId('net-worth-chart-area');
    area.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1100, height: 200, right: 1100, bottom: 200 }) as DOMRect;
    return area;
  }

  const text = (element: HTMLElement) => element.textContent?.replaceAll(' ', ' ');

  it('não mostra nada até o mouse entrar', () => {
    renderWithWidth();

    expect(screen.queryByTestId('net-worth-tooltip')).toBeNull();
  });

  it('mostra o mês e o patrimônio do ponto mais próximo do mouse', () => {
    const area = renderWithWidth();

    fireEvent.pointerMove(area, { clientX: 540 });

    const tooltip = screen.getByTestId('net-worth-tooltip');
    expect(text(tooltip)).toContain('jun 2026');
    expect(text(tooltip)).toContain('R$ 15,00');
  });

  it('no último ponto, mostra "hoje"', () => {
    const area = renderWithWidth();

    fireEvent.pointerMove(area, { clientX: 1100 });

    expect(text(screen.getByTestId('net-worth-tooltip'))).toContain('hoje');
  });

  it('some quando o mouse sai', () => {
    const area = renderWithWidth();
    fireEvent.pointerMove(area, { clientX: 100 });

    fireEvent.pointerLeave(area);

    expect(screen.queryByTestId('net-worth-tooltip')).toBeNull();
  });

  it('o toque também mostra o cartão', () => {
    const area = renderWithWidth();

    fireEvent.pointerDown(area, { clientX: 0 });

    expect(text(screen.getByTestId('net-worth-tooltip'))).toContain('jan 2026');
  });

  it('é decorativo, e o negativo aparece com "−"', () => {
    const area = renderWithWidth(POINTS.map((point) => ({ ...point, amount: -point.amount })));

    fireEvent.pointerMove(area, { clientX: 0 });

    const tooltip = screen.getByTestId('net-worth-tooltip');
    expect(tooltip.getAttribute('aria-hidden')).toBe('true');
    expect(text(tooltip)).toContain('−');
  });
});

describe('NetWorthChart — animação', () => {
  it('se desenha da esquerda para a direita, menos para quem pede menos movimento', () => {
    const { container } = render(<NetWorthChart points={POINTS} />);
    const classes = container.querySelector('svg')!.getAttribute('class');

    expect(classes).toContain('animate-chart-reveal');
    expect(classes).toContain('motion-reduce:animate-none');
  });
});
