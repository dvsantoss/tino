// @vitest-environment jsdom
import type { UseQueryResult } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AccountBalances } from '@/domains/dashboard/components/AccountBalances';
import type { AccountBalance, DashboardAccounts } from '@/domains/dashboard/services/dashboard';

const NBSP = ' ';
const text = (element: Element | null) => (element?.textContent ?? '').replaceAll(NBSP, ' ');

function account(name: string, balance: number, type: AccountBalance['type'] = 'CHECKING') {
  return { id: name, name, type, balance };
}

// Exemplo do artboard, em ordem de criação
const ARTBOARD = [
  account('Conta corrente', 624030),
  account('Carteira', 34025, 'CASH'),
  account('Reserva de emergência', 1085000, 'SAVINGS'),
  account('Conta digital', 100000),
];

function query(
  accounts = ARTBOARD,
  overrides: Partial<UseQueryResult<DashboardAccounts>> = {},
): UseQueryResult<DashboardAccounts> {
  return {
    data: { month: '2026-11', endDate: '2026-11-22', accounts },
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as UseQueryResult<DashboardAccounts>;
}

function renderWidget(result = query()) {
  render(<AccountBalances query={result} isDesktop />);
  return screen.getByRole('region', { name: 'Saldo por conta' });
}

const items = (widget: HTMLElement) => within(widget).getAllByRole('listitem');
const barWidth = (item: HTMLElement) =>
  within(item).queryByTestId<HTMLElement>('account-bar')?.style.width ?? null;

describe('AccountBalances', () => {
  it('lista as contas do maior saldo para o menor, com tipo e saldo', () => {
    const widget = renderWidget();

    expect(items(widget).map(text)).toEqual([
      'Reserva de emergência · PoupançaR$ 10.850,00',
      'Conta corrente · Conta correnteR$ 6.240,30',
      'Conta digital · Conta correnteR$ 1.000,00',
      'Carteira · DinheiroR$ 340,25',
    ]);
  });

  it('a barra da maior é cheia e as outras proporcionais, escondidas do leitor de tela', () => {
    const widget = renderWidget();

    const [reserve, checking, , wallet] = items(widget);
    expect(barWidth(reserve!)).toBe('100%');
    expect(parseFloat(barWidth(checking!)!)).toBeCloseTo(57.5, 1);
    expect(parseFloat(barWidth(wallet!)!)).toBeCloseTo(3.1, 1);
    expect(
      within(reserve!).getByTestId('account-bar').parentElement!.getAttribute('aria-hidden'),
    ).toBe('true');
  });

  it('a conta negativa vem por último, com "−R$" e barra em Alerta', () => {
    const widget = renderWidget(
      query([account('Cartão', -128490, 'CREDIT_CARD'), account('Conta corrente', 624030)]),
    );

    const card = items(widget).at(-1)!;
    expect(text(card)).toBe('Cartão · Cartão de crédito−R$ 1.284,90');
    expect(within(card).getByText(/1\.284,90/).className).toContain('text-alert');
    expect(within(card).getByTestId('account-bar').className).toContain('bg-alert');
  });

  it('saldo zero fica sem barra', () => {
    const widget = renderWidget(query([account('Carteira', 0, 'CASH')]));

    expect(barWidth(items(widget)[0]!)).toBeNull();
  });

  it('"Contas →" leva para a tela Contas, sem a caixa de fatura', () => {
    const widget = renderWidget();

    expect(within(widget).getByRole('link', { name: 'Contas →' }).getAttribute('href')).toBe(
      '/contas',
    );
    expect(text(widget)).not.toContain('Fatura');
  });

  it('carregando, avisa no espaço do widget', () => {
    const widget = renderWidget(query(ARTBOARD, { data: undefined }));

    expect(within(widget).getByRole('status').textContent).toBe('Carregando saldo por conta…');
  });

  it('com erro, avisa e tenta de novo', async () => {
    const result = query(ARTBOARD, { data: undefined, isError: true });
    const widget = renderWidget(result);

    expect(within(widget).getByRole('alert').textContent).toContain(
      'Não foi possível carregar o saldo por conta.',
    );
    await userEvent.click(within(widget).getByRole('button', { name: 'Tentar de novo' }));

    expect(result.refetch).toHaveBeenCalled();
  });
});
