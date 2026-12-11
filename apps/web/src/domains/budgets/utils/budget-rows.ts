import type { BudgetItem } from '@/domains/budgets/services/budgets';
import type { Category } from '@/domains/categories/services/categories';

// amount null = sem orçamento no mês
export type BudgetRow = { category: Category; subtitle: string; amount: number | null };

export type BudgetTableData = { rows: BudgetRow[]; total: number };

// Categorias de despesa de 1º nível: orçadas pelo maior valor, depois as sem orçamento por nome
export function buildBudgetRows(categories: Category[], budgets: BudgetItem[]): BudgetTableData {
  const amounts = new Map(budgets.map((budget) => [budget.categoryId, budget.amount]));
  const byName = (a: Category, b: Category) => a.name.localeCompare(b.name, 'pt-BR');

  const rows = categories
    .filter((category) => category.type === 'EXPENSE' && category.parentId === null)
    .map((category) => ({
      category,
      subtitle: categories
        .filter((child) => child.parentId === category.id)
        .sort(byName)
        .map((child) => child.name)
        .join(', '),
      amount: amounts.get(category.id) ?? null,
    }))
    .sort((a, b) => {
      if (a.amount === null || b.amount === null) {
        if (a.amount !== b.amount) return a.amount === null ? 1 : -1;
        return byName(a.category, b.category);
      }
      return b.amount - a.amount || byName(a.category, b.category);
    });

  const total = rows.reduce((sum, row) => sum + (row.amount ?? 0), 0);
  return { rows, total };
}
