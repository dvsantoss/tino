// @vitest-environment jsdom
import { CATEGORY_COLORS } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BudgetsScreen } from '@/domains/budgets/components/BudgetsScreen';
import type { MonthBudgets, MonthSummary } from '@/domains/budgets/services/budgets';
import { category } from '@/shared/testing/fixtures';

const service = vi.hoisted(() => ({
  getBudgets: vi.fn(),
  getBudgetMonths: vi.fn(),
  saveBudgets: vi.fn(),
  copyBudgets: vi.fn(),
}));

vi.mock('@/domains/budgets/services/budgets', () => service);
vi.mock('@/domains/categories/services/categories', () => ({
  listCategories: () =>
    Promise.resolve([
      category({ id: 'food', name: 'Alimentação' }),
      category({ id: 'housing', name: 'Moradia', color: CATEGORY_COLORS.housing }),
    ]),
}));
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => true }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/orcamentos',
}));

const NBSP = ' ';
// Hoje é dezembro de 2026: a origem é novembro, e a grade vai de dez/26 a nov/27
const NOVEMBER: MonthBudgets = {
  month: '2026-11',
  budgets: [
    { categoryId: 'housing', amount: 170000 },
    { categoryId: 'food', amount: 90000 },
  ],
};
const JANUARY_BEFORE: MonthBudgets = {
  month: '2027-01',
  budgets: [{ categoryId: 'food', amount: 50000 }],
};

function summaries(): MonthSummary[] {
  const months = [
    '2026-12',
    ...Array.from({ length: 11 }, (_, i) => `2027-${String(i + 1).padStart(2, '0')}`),
  ];
  return months.map((month) =>
    month === '2027-01'
      ? { month, total: 50000, categoryCount: 1 }
      : { month, total: 0, categoryCount: 0 },
  );
}

async function openCopy() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <BudgetsScreen />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  const button = await screen.findByRole<HTMLButtonElement>('button', {
    name: 'Copiar do mês anterior',
  });
  await waitFor(() => expect(button.disabled).toBe(false));
  await user.click(button);
  await screen.findByRole('group', { name: 'Meses de destino' });
  return user;
}

const modal = () => within(screen.getByRole('dialog', { name: /Copiar o orçamento/ }));
const tile = (name: RegExp) => modal().getByRole('button', { name });
const pressed = (name: RegExp) => tile(name).getAttribute('aria-pressed');

describe('CopyBudgetDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T12:00:00Z') });
    service.getBudgets.mockImplementation((month: string) =>
      Promise.resolve(month === '2026-11' ? NOVEMBER : { month, budgets: [] }),
    );
    service.getBudgetMonths.mockResolvedValue(summaries());
    service.copyBudgets.mockResolvedValue({
      copied: ['2026-12'],
      before: [{ month: '2026-12', budgets: [] }],
    });
    service.saveBudgets.mockImplementation((months: MonthBudgets[]) => Promise.resolve(months));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('mostra a origem e 12 meses a partir do mês da tela, com o da tela marcado', async () => {
    await openCopy();

    expect(modal().getByRole('heading').textContent).toBe('Copiar o orçamento de novembro');
    expect(modal().getByText(/2 categorias/).textContent).toBe(`R$${NBSP}2.600,00 · 2 categorias`);
    const tiles = within(modal().getByRole('group', { name: 'Meses de destino' })).getAllByRole(
      'button',
    );
    expect(tiles).toHaveLength(12);
    expect(tiles[0]!.getAttribute('aria-label')).toBe('dezembro 2026, vai receber');
    expect(tiles[11]!.getAttribute('aria-label')).toBe('novembro 2027, sem orçamento');
    expect(pressed(/janeiro 2027/)).toBe('false');
    expect(tile(/janeiro 2027/).getAttribute('aria-label')).toBe(
      `janeiro 2027, já tem · R$${NBSP}500`,
    );
    expect(service.getBudgetMonths).toHaveBeenCalledWith('2026-12');
    expect(modal().getByRole('button', { name: 'Copiar para 1 mês' })).toBeTruthy();
  });

  it('os atalhos e os cliques mudam a seleção, o resumo e o botão', async () => {
    const user = await openCopy();

    await user.click(modal().getByRole('button', { name: 'Próximos 3' }));
    expect(modal().getByText('3 meses selecionados · 1 já tem e será mantido')).toBeTruthy();
    expect(modal().getByRole('button', { name: 'Copiar para 2 meses' })).toBeTruthy();

    await user.click(tile(/março 2027/));
    expect(pressed(/março 2027/)).toBe('true');
    expect(modal().getByRole('button', { name: 'Copiar para 3 meses' })).toBeTruthy();

    await user.click(modal().getByRole('button', { name: 'Limpar' }));
    expect(modal().getByText('Nenhum mês selecionado')).toBeTruthy();
    const copy = modal().getByRole<HTMLButtonElement>('button', { name: 'Copiar' });
    expect(copy.disabled).toBe(true);
  });

  it('só meses com orçamento, sem substituir, deixam o botão desabilitado', async () => {
    const user = await openCopy();

    await user.click(tile(/dezembro 2026/));
    await user.click(tile(/janeiro 2027/));
    expect(tile(/janeiro 2027/).getAttribute('aria-label')).toBe('janeiro 2027, mantém o atual');
    expect(modal().getByRole<HTMLButtonElement>('button', { name: 'Copiar' }).disabled).toBe(true);

    await user.click(modal().getByLabelText('Substituir os meses que já têm orçamento'));
    expect(tile(/janeiro 2027/).getAttribute('aria-label')).toBe('janeiro 2027, vai substituir');
    expect(modal().getByRole('button', { name: 'Copiar para 1 mês' })).toBeTruthy();
  });

  it('copia do mês anterior e desfaz com o estado de antes', async () => {
    service.copyBudgets.mockResolvedValue({
      copied: ['2026-12', '2027-01'],
      before: [{ month: '2026-12', budgets: [] }, JANUARY_BEFORE],
    });
    const user = await openCopy();

    await user.click(tile(/janeiro 2027/));
    await user.click(modal().getByLabelText('Substituir os meses que já têm orçamento'));
    await user.click(modal().getByRole('button', { name: 'Copiar para 2 meses' }));

    expect(service.copyBudgets).toHaveBeenCalledWith({
      from: '2026-11',
      to: ['2026-12', '2027-01'],
      replace: true,
    });
    const done = await modal().findByRole('status');
    expect(done.textContent).toContain('Orçamento copiado para 2 meses');
    expect(done.textContent).toContain('DEZ/26 · JAN/27');

    await user.click(modal().getByRole('button', { name: 'Desfazer' }));
    expect(service.saveBudgets).toHaveBeenCalledWith([
      { month: '2026-12', budgets: [] },
      JANUARY_BEFORE,
    ]);
    expect((await modal().findByRole('status')).textContent).toBe(
      'Cópia desfeita: os meses voltaram ao que eram.',
    );
  });

  it('falha ao copiar mostra o erro e mantém a seleção', async () => {
    service.copyBudgets.mockRejectedValue(new Error('rede'));
    const user = await openCopy();

    await user.click(modal().getByRole('button', { name: 'Copiar para 1 mês' }));

    expect((await modal().findByRole('alert')).textContent).toBe(
      'Não foi possível copiar. Tente de novo.',
    );
    expect(pressed(/dezembro 2026/)).toBe('true');
  });
});
