// @vitest-environment jsdom
import type { UseQueryResult } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { RecentTransactions } from '@/domains/dashboard/components/RecentTransactions';
import type { DashboardRecent } from '@/domains/dashboard/services/dashboard';
import type { TransactionListItem } from '@/domains/transactions/services/transactions';

const NBSP = ' ';
const text = (element: Element | null) => (element?.textContent ?? '').replaceAll(NBSP, ' ');
const ACCOUNT = '0197a0b2-0000-7000-8000-000000000002';
const CHECKING = { id: ACCOUNT, name: 'Conta corrente' };
const WALLET = { id: '0197a0b2-0000-7000-8000-000000000003', name: 'Carteira' };

function item(
  id: string,
  description: string,
  date: string,
  amount: number,
  category: [string, string] | null = ['Alimentação', '#E0A44A'],
): TransactionListItem {
  return {
    id,
    type: category === null ? 'TRANSFER' : amount > 0 ? 'INCOME' : 'EXPENSE',
    amount,
    date,
    description,
    note: null,
    category: category && { label: category[0], color: category[1] },
    account: CHECKING,
    toAccount: category === null ? WALLET : null,
    tags: [],
  };
}

// As 6 do artboard, com hoje em 22/11
const ARTBOARD = [
  item('t1', 'Supermercado', '2026-11-22', -6860),
  item('t2', 'Ingresso festival · 1/2', '2026-11-21', -38000, ['Lazer', '#D9779C']),
  item('t3', 'Corrida por app', '2026-11-21', -2490, ['Transporte', '#4FA3C7']),
  item('t4', 'Delivery jantar', '2026-11-20', -5840),
  item('t5', 'Farmácia', '2026-11-19', -4630, ['Saúde', '#9B85D6']),
  item('t6', 'Freela · landing page', '2026-11-15', 105000, ['Freelas', '#17794A']),
];

function query(
  items = ARTBOARD,
  overrides: Partial<UseQueryResult<DashboardRecent>> = {},
): UseQueryResult<DashboardRecent> {
  return {
    data: { month: '2026-11', today: '2026-11-22', items },
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as UseQueryResult<DashboardRecent>;
}

function renderWidget({ isDesktop = true, result = query(), accountIds = [ACCOUNT] } = {}) {
  render(
    <RecentTransactions
      query={result}
      month="2026-11"
      accountIds={accountIds}
      currentMonth="2026-12"
      isDesktop={isDesktop}
    />,
  );
  return screen.getByRole('region', { name: 'Últimas transações' });
}

const rows = (widget: HTMLElement) =>
  within(widget)
    .getAllByRole('listitem')
    .map((row) => within(row).getByRole('link'));

describe('RecentTransactions', () => {
  it('desktop: as 6 linhas com data, descrição, categoria e valor com sinal', () => {
    const widget = renderWidget();

    const links = rows(widget);
    expect(links.map((link) => link.getAttribute('aria-label')!.replaceAll(NBSP, ' '))).toEqual([
      '22 nov, Supermercado, Alimentação, −R$ 68,60',
      '21 nov, Ingresso festival · 1/2, Lazer, −R$ 380,00',
      '21 nov, Corrida por app, Transporte, −R$ 24,90',
      '20 nov, Delivery jantar, Alimentação, −R$ 58,40',
      '19 nov, Farmácia, Saúde, −R$ 46,30',
      '15 nov, Freela · landing page, Freelas, +R$ 1.050,00',
    ]);
    expect(text(links[0]!)).toBe('22 novSupermercadoAlimentação−R$ 68,60');
  });

  it('pinta a receita de Positivo, a despesa em tinta e a amostra na cor da categoria', () => {
    const widget = renderWidget();
    const [expense, , , , , income] = rows(widget);

    expect(within(income!).getByText(/1\.050,00/).className).toContain('text-positive');
    expect(within(expense!).getByText(/68,60/).className).not.toContain('text-positive');
    const swatch = expense!.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(swatch.style.backgroundColor).toBe('rgb(224, 164, 74)');
  });

  it('mostra a transferência numa linha só, com De → Para', () => {
    const widget = renderWidget({
      result: query([item('t7', 'Para a carteira', '2026-11-10', 20000, null)]),
    });

    const [transfer] = rows(widget);
    expect(text(transfer!)).toBe('10 novPara a carteiraConta corrente → Carteira⇄ R$ 200,00');
  });

  it('cada linha abre o detalhe no extrato; "Ver extrato →" abre o mês e as contas', () => {
    const widget = renderWidget();

    expect(rows(widget)[0]!.getAttribute('href')).toBe(
      `/transacoes?de=2026-11-01&ate=2026-11-30&conta=${ACCOUNT}&transacao=t1`,
    );
    expect(within(widget).getByRole('link', { name: 'Ver extrato →' }).getAttribute('href')).toBe(
      `/transacoes?de=2026-11-01&ate=2026-11-30&conta=${ACCOUNT}`,
    );
  });

  it('celular: "Hoje · Alimentação", "Ontem · Lazer" e "Ver todas →"', () => {
    const widget = renderWidget({ isDesktop: false });

    const links = rows(widget);
    expect(links).toHaveLength(6);
    expect(text(links[0]!)).toBe('SupermercadoHoje · Alimentação−R$ 68,60');
    expect(text(links[1]!)).toBe('Ingresso festival · 1/2Ontem · Lazer−R$ 380,00');
    expect(text(links[3]!)).toBe('Delivery jantar20 nov · Alimentação−R$ 58,40');
    expect(within(widget).getByRole('link', { name: 'Ver todas →' })).toBeTruthy();
  });

  it('sem transação no mês até hoje, diz isso', () => {
    const widget = renderWidget({ result: query([]) });

    expect(within(widget).getByText('Nenhuma transação em novembro até hoje.')).toBeTruthy();
    expect(within(widget).queryByRole('list')).toBeNull();
  });

  it('carregando, avisa no espaço do widget', () => {
    const widget = renderWidget({ result: query(ARTBOARD, { data: undefined }) });

    expect(within(widget).getByRole('status').textContent).toBe('Carregando últimas transações…');
  });

  it('com erro, avisa e tenta de novo', async () => {
    const result = query(ARTBOARD, { data: undefined, isError: true });
    const widget = renderWidget({ result });

    expect(within(widget).getByRole('alert').textContent).toContain(
      'Não foi possível carregar as últimas transações.',
    );
    await userEvent.click(within(widget).getByRole('button', { name: 'Tentar de novo' }));

    expect(result.refetch).toHaveBeenCalled();
  });
});
