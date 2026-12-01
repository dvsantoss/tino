// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { NetWorthSummary } from '@/domains/accounts/components/NetWorthSummary';
import type { Account, NetWorthPoint } from '@/domains/accounts/services/accounts';

const ACCOUNT: Account = {
  id: 'a',
  name: 'Conta corrente',
  type: 'CHECKING',
  initialBalance: 1714565,
  archived: false,
  balance: 1714565,
  balanceHistory: Array<number>(7).fill(1714565),
  lastTransactionDate: null,
};

const series = (first: number, last: number): NetWorthPoint[] =>
  Array.from({ length: 12 }, (_, index) => ({
    date: `2026-${String(index + 1).padStart(2, '0')}-28`,
    amount: index === 0 ? first : index === 11 ? last : first,
  }));

const text = (element: HTMLElement) => element.textContent?.replaceAll('\u00a0', ' ');

describe('NetWorthSummary', () => {
  it('alta: seta, valor em Positivo e leitura "Subiu"', () => {
    render(<NetWorthSummary accounts={[ACCOUNT]} history={series(920000, 1714565)} />);

    const variation = screen.getByText(/nos últimos 12 meses/);
    expect(text(variation)).toBe('↑ Subiu R$ 7.945,65 nos últimos 12 meses');
    expect(variation.className).toContain('text-positive');
  });

  it('queda: seta para baixo, valor sem sinal em Alerta e leitura "Caiu"', () => {
    render(<NetWorthSummary accounts={[ACCOUNT]} history={series(1714565, 1594565)} />);

    const variation = screen.getByText(/nos últimos 12 meses/);
    expect(text(variation)).toBe('↓ Caiu R$ 1.200,00 nos últimos 12 meses');
    expect(variation.className).toContain('text-alert');
  });

  it('variação zero: texto neutro e sem seta', () => {
    render(<NetWorthSummary accounts={[ACCOUNT]} history={series(1714565, 1714565)} />);

    const variation = screen.getByText('Sem variação nos últimos 12 meses');
    expect(variation.className).toContain('text-muted');
    expect(variation.textContent).not.toMatch(/[↑↓]/);
  });

  it('a seta é escondida do leitor de tela', () => {
    render(<NetWorthSummary accounts={[ACCOUNT]} history={series(920000, 1714565)} />);

    const arrow = screen.getByText('↑', { exact: false });
    expect(arrow.getAttribute('aria-hidden')).toBe('true');
  });

  it('mantém o patrimônio e o gráfico na mesma seção', () => {
    render(<NetWorthSummary accounts={[ACCOUNT]} history={series(920000, 1714565)} />);

    const section = screen.getByRole('region', { name: 'Patrimônio' });
    expect(section.contains(screen.getByTestId('net-worth-chart'))).toBe(true);
    expect(text(section)).toContain('17.145,65');
  });
});
