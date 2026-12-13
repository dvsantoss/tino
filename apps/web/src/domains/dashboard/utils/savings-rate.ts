import type { MonthFlow } from '@/domains/dashboard/services/dashboard';

// Parte da receita que sobrou; negativa quando as despesas passam das receitas
export function savingsRate(income: number, expense: number): number | null {
  return income > 0 ? (income - expense) / income : null;
}

// Média das taxas dos meses com receita; os sem receita ficam fora
export function averageSavingsRate(history: MonthFlow[]): number | null {
  const rates = history.flatMap(({ income, expense }) => {
    const rate = savingsRate(income, expense);
    return rate === null ? [] : [rate];
  });
  if (rates.length === 0) return null;
  return rates.reduce((total, rate) => total + rate, 0) / rates.length;
}
