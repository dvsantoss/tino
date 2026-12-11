// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AssetComposition } from '@/domains/accounts/components/AssetComposition';
import { account } from '@/shared/testing/fixtures';

const ACCOUNTS = [
  account({ id: 'a', name: 'Reserva', balance: 300000 }),
  account({ id: 'b', name: 'Corrente', balance: 100000 }),
];
const text = (element: HTMLElement) => element.textContent?.replaceAll(' ', ' ');
const slices = () => screen.getAllByTestId('asset-slice');

describe('AssetComposition — hover', () => {
  it('mostra a conta, o saldo e a fatia, centrado na faixa', () => {
    render(<AssetComposition accounts={ACCOUNTS} />);

    fireEvent.pointerEnter(slices()[1]!);

    const tooltip = screen.getByTestId('asset-tooltip');
    expect(text(tooltip)).toBe('CorrenteR$ 1.000,00 · 25,0%');
    expect(tooltip.style.left).toBe('87.5%');
    expect(slices()[0]!.className).toContain('opacity-40');
    expect(slices()[1]!.className).not.toContain('opacity-40');
  });

  it('o hover na legenda destaca a mesma faixa, sem esmaecer o texto', () => {
    render(<AssetComposition accounts={ACCOUNTS} />);

    fireEvent.pointerEnter(screen.getByText('Reserva').closest('li')!);

    expect(text(screen.getByTestId('asset-tooltip'))).toContain('Reserva');
    expect(slices()[1]!.className).toContain('opacity-40');
    expect(screen.getByText('Corrente').closest('li')!.className).not.toContain('opacity');
  });

  it('some quando o mouse sai', () => {
    render(<AssetComposition accounts={ACCOUNTS} />);

    fireEvent.pointerEnter(slices()[0]!);
    fireEvent.pointerLeave(slices()[0]!.parentElement!.parentElement!);

    expect(screen.queryByTestId('asset-tooltip')).toBeNull();
  });

  it('as faixas crescem em sequência, menos para quem pede menos movimento', () => {
    render(<AssetComposition accounts={ACCOUNTS} />);

    expect(slices()[0]!.className).toContain('animate-grow-x');
    expect(slices()[0]!.className).toContain('motion-reduce:animate-none');
    expect(slices()[1]!.style.animationDelay).toBe('80ms');
  });
});
