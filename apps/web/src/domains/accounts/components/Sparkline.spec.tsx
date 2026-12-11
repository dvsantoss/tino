// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Sparkline } from '@/domains/accounts/components/Sparkline';

const VALUES = [100000, 110000, 90000, 120000, 130000, 125000, -5000];
const text = (element: HTMLElement) => element.textContent?.replaceAll(' ', ' ');

function renderSparkline() {
  render(<Sparkline values={VALUES} negative={false} day="2026-12-11" />);
  const area = screen.getByTestId('sparkline');
  area.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 130, height: 32, right: 130, bottom: 32 }) as DOMRect;
  return area;
}

describe('Sparkline — hover', () => {
  it('não mostra nada até o mouse entrar', () => {
    renderSparkline();

    expect(screen.queryByTestId('sparkline-tooltip')).toBeNull();
  });

  it('mostra o mês e o saldo do ponto mais próximo', () => {
    const area = renderSparkline();

    fireEvent.pointerMove(area, { clientX: 22 });

    expect(text(screen.getByTestId('sparkline-tooltip'))).toBe('jul 2026R$ 1.100,00');
  });

  it('chama o último ponto de hoje e pinta saldo negativo de alerta', () => {
    const area = renderSparkline();

    fireEvent.pointerMove(area, { clientX: 130 });

    const tooltip = screen.getByTestId('sparkline-tooltip');
    expect(text(tooltip)).toBe('hoje−R$ 50,00');
    expect(tooltip.innerHTML).toContain('text-alert');
  });

  it('some quando o mouse sai', () => {
    const area = renderSparkline();

    fireEvent.pointerMove(area, { clientX: 60 });
    fireEvent.pointerLeave(area);

    expect(screen.queryByTestId('sparkline-tooltip')).toBeNull();
  });

  it('anima a entrada, menos para quem pede menos movimento', () => {
    const { container } = render(<Sparkline values={VALUES} negative={false} day="2026-12-11" />);
    const classes = container.querySelector('svg')!.getAttribute('class');

    expect(classes).toContain('animate-chart-reveal');
    expect(classes).toContain('motion-reduce:animate-none');
  });
});
