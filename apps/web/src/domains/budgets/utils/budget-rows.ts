import type { BudgetItem, BudgetProgress, MonthHistory } from '@/domains/budgets/services/budgets';
import type { Category } from '@/domains/categories/services/categories';

// ok até 90% do orçado; caution de 90% a 100%; alert acima de 100%
export type BudgetLevel = 'ok' | 'caution' | 'alert';

export const CAUTION_RATIO = 0.9;

// amount null = sem orçamento no mês; aí remaining, percent e level também ficam null
export type BudgetRow = {
  category: Category;
  subtitle: string;
  amount: number | null;
  spent: number;
  committed: number;
  remaining: number | null;
  // Gasto ÷ orçado, sem o comprometido (1 = 100%)
  percent: number | null;
  level: BudgetLevel | null;
  history: MonthHistory[];
};

export type BudgetTableData = { rows: BudgetRow[]; total: number };

export function budgetLevel(percent: number): BudgetLevel {
  if (percent > 1) return 'alert';
  return percent >= CAUTION_RATIO ? 'caution' : 'ok';
}

// Categorias de despesa de 1º nível: orçadas pelo maior valor, depois as sem orçamento por nome
export function buildBudgetRows(
  categories: Category[],
  budgets: BudgetItem[],
  progress?: BudgetProgress,
): BudgetTableData {
  const amounts = new Map(budgets.map((budget) => [budget.categoryId, budget.amount]));
  const progressOf = new Map(progress?.categories.map((item) => [item.categoryId, item]));
  const byName = (a: Category, b: Category) => a.name.localeCompare(b.name, 'pt-BR');

  const rows = categories
    .filter((category) => category.type === 'EXPENSE' && category.parentId === null)
    .map((category): BudgetRow => {
      const amount = amounts.get(category.id) ?? null;
      const { spent = 0, committed = 0, history = [] } = progressOf.get(category.id) ?? {};
      const percent = amount === null ? null : spent / amount;
      return {
        category,
        subtitle: categories
          .filter((child) => child.parentId === category.id)
          .sort(byName)
          .map((child) => child.name)
          .join(', '),
        amount,
        spent,
        committed,
        remaining: amount === null ? null : amount - spent - committed,
        percent,
        level: percent === null ? null : budgetLevel(percent),
        history,
      };
    })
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
