// @vitest-environment jsdom
import { monthPeriod, TRANSACTION_MESSAGES } from '@repo/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FiltersDialog } from '@/domains/transactions/components/FiltersDialog';
import type { FilterSection } from '@/domains/transactions/components/filters/sections';
import {
  defaultFilters,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';
import { account, category } from '@/shared/testing/fixtures';

const DECEMBER = monthPeriod('2026-12-07');
const ACCOUNTS = [
  account({ id: 'checking', name: 'Conta corrente' }),
  account({ id: 'old', name: 'Banco antigo', archived: true }),
];
const CATEGORIES = [
  category({ id: 'leisure', name: 'Lazer' }),
  category({ id: 'shows', name: 'Shows', parentId: 'leisure' }),
  category({ id: 'salary', name: 'Salário', type: 'INCOME' }),
];

function renderDialog(section: FilterSection, filters: Partial<StatementFilters> = {}) {
  const onApply = vi.fn();
  const onClose = vi.fn();
  render(
    <FiltersDialog
      section={section}
      filters={{ ...defaultFilters(DECEMBER), search: 'mercado', ...filters }}
      currentMonth={DECEMBER}
      accounts={ACCOUNTS}
      categories={CATEGORIES}
      tags={[
        { id: 'trip', name: 'viagem', transactionCount: 3 },
        { id: 'work', name: 'trabalho', transactionCount: 1 },
      ]}
      onApply={onApply}
      onClose={onClose}
    />,
  );
  return { onApply, onClose, user: userEvent.setup() };
}

// Desktop e celular têm "Aplicar": o do rodapé é o último
const applyButton = () => screen.getAllByRole('button', { name: 'Aplicar' }).at(-1)!;

describe('FiltersDialog', () => {
  it('abre com o foco na seção do chip clicado', async () => {
    renderDialog('account');

    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByLabelText('Conta corrente')),
    );
  });

  it('aplica as escolhas mantendo a busca, com as arquivadas ao fim', async () => {
    const { onApply, user } = renderDialog('account');

    expect(screen.getByText('Arquivadas')).toBeTruthy();
    await user.click(screen.getByLabelText('Banco antigo'));
    await user.click(screen.getByLabelText('Despesa'));
    await user.type(screen.getByLabelText('De (R$)'), '50');
    await user.click(applyButton());

    expect(onApply).toHaveBeenCalledWith({
      ...defaultFilters(DECEMBER),
      search: 'mercado',
      accountIds: ['old'],
      types: ['EXPENSE'],
      minAmount: 5000,
    });
  });

  it('filtra por tags, na ordem de uso, e abre com o foco na seção', async () => {
    const { onApply, user } = renderDialog('tag', { tagIds: ['work'] });

    const section = screen.getByRole('group', { name: 'Tags' });
    await waitFor(() =>
      expect(document.activeElement).toBe(within(section).getByLabelText('#viagem')),
    );
    expect(
      within(section)
        .getAllByRole('checkbox')
        .map((box) => box.parentElement?.textContent),
    ).toEqual(['#viagem', '#trabalho']);
    expect(within(section).getByLabelText<HTMLInputElement>('#trabalho').checked).toBe(true);

    await user.click(within(section).getByLabelText('#viagem'));
    await user.click(applyButton());

    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ tagIds: ['work', 'trip'] }));
  });

  it('troca de mês pelas setas', async () => {
    const { onApply, user } = renderDialog('period');

    expect(screen.getByText('Dezembro 2026')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(screen.getByText('Novembro 2026')).toBeTruthy();
    await user.click(applyButton());

    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ period: monthPeriod('2026-11-01') }),
    );
  });

  it('não aplica intervalo invertido', async () => {
    const { onApply, user } = renderDialog('period');

    await user.click(screen.getByRole('button', { name: 'Personalizado' }));
    await user.type(screen.getByLabelText('De'), '2026-11-20');
    await user.type(screen.getByLabelText('Até'), '2026-11-10');
    await user.click(applyButton());

    expect(screen.getByText(TRANSACTION_MESSAGES.periodOrderInvalid)).toBeTruthy();
    expect(onApply).not.toHaveBeenCalled();
  });

  it('marcar a categoria inclui e trava as subcategorias', async () => {
    const { onApply, user } = renderDialog('category', { categoryIds: ['shows'] });

    await user.click(screen.getByLabelText('Lazer'));

    const shows = screen.getByLabelText<HTMLInputElement>('Shows');
    expect([shows.checked, shows.disabled]).toEqual([true, true]);
    await user.click(applyButton());
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ categoryIds: ['leisure'] }));
  });

  it('não aplica mínimo maior que o máximo', async () => {
    const { onApply, user } = renderDialog('amount');

    await user.type(screen.getByLabelText('De (R$)'), '200');
    await user.type(screen.getByLabelText('Até (R$)'), '100');
    await user.click(applyButton());

    expect(screen.getByText(TRANSACTION_MESSAGES.amountRangeInvalid)).toBeTruthy();
    expect(onApply).not.toHaveBeenCalled();
  });

  it('"Limpar" volta o rascunho ao padrão e "Cancelar" fecha sem aplicar', async () => {
    const { onApply, onClose, user } = renderDialog('type', { types: ['INCOME'] });

    await user.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(screen.getByLabelText<HTMLInputElement>('Receita').checked).toBe(false);

    await user.click(screen.getAllByRole('button', { name: 'Cancelar' }).at(-1)!);
    expect(onClose).toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
  });
});
