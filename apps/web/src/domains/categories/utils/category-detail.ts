import { formatBRL, formatDate, monthPeriod, type CategoryType, type IsoDate } from '@repo/shared';

import type { CategoryDetail, CategoryDetailMonth } from '@/domains/categories/services/categories';
import {
  defaultFilters,
  serializeStatementFilters,
} from '@/domains/transactions/utils/statement-filters';
import { formatPercent } from '@/shared/utils/percent';

// Diferença menor que isso conta como "na média", como no histórico da transação
const AVERAGE_TOLERANCE = 0.05;

export type ComparisonTone = 'alert' | 'positive' | 'muted';

export type MonthComparison = {
  direction: 'up' | 'down' | 'equal';
  // Sem sinal
  ratio: number;
  previousMonth: IsoDate;
  previousTotal: number;
  tone: ComparisonTone;
};

const currentTotal = ({ months }: CategoryDetail) => months.at(-1)?.total ?? 0;

// Mês atual contra o anterior; null quando o anterior não teve lançamento
export function monthComparison(
  detail: CategoryDetail,
  type: CategoryType,
): MonthComparison | null {
  const previous = detail.months.at(-2);
  if (!previous || previous.total === 0) return null;

  const change = (currentTotal(detail) - previous.total) / previous.total;
  const direction =
    Math.round(Math.abs(change) * 1000) === 0 ? 'equal' : change > 0 ? 'up' : 'down';
  // Gastar mais e receber menos é ruim; o contrário é bom
  const isBad = (direction === 'up') === (type === 'EXPENSE');

  return {
    direction,
    ratio: Math.abs(change),
    previousMonth: previous.month,
    previousTotal: previous.total,
    tone: direction === 'equal' ? 'muted' : isBad ? 'alert' : 'positive',
  };
}

const ARROWS: Record<MonthComparison['direction'], string> = { up: '↑', down: '↓', equal: '=' };

// "↑ 12,8% vs outubro"
export function comparisonLabel(comparison: MonthComparison): string {
  const month = formatDate(comparison.previousMonth, 'month');
  return `${ARROWS[comparison.direction]} ${formatPercent(comparison.ratio)} vs ${month}`;
}

// Parte da categoria no total do tipo; null quando um dos dois é zero
export function typeShare(detail: CategoryDetail): number | null {
  const total = currentTotal(detail);
  if (total === 0 || detail.typeMonthTotal === 0) return null;
  return total / detail.typeMonthTotal;
}

// "23,7% dos seus gastos"
export function shareLabel(share: number, type: CategoryType): string {
  return `${formatPercent(share)} ${type === 'EXPENSE' ? 'dos seus gastos' : 'das suas receitas'}`;
}

// "Seus gastos em novembro"
export function typeTotalLabel(type: CategoryType, month: IsoDate): string {
  const name = formatDate(month, 'month');
  return type === 'EXPENSE' ? `Seus gastos em ${name}` : `Suas receitas em ${name}`;
}

// Média dos 12 meses, contando o atual e os vazios; null quando todos são zero
export function yearAverage(months: CategoryDetailMonth[]): number | null {
  if (months.every(({ total }) => total === 0)) return null;
  return Math.round(months.reduce((sum, { total }) => sum + total, 0) / months.length);
}

export type YearBar = CategoryDetailMonth & {
  // "nov" e "n"
  label: string;
  initial: string;
  // Altura em % da escala, que vai até o maior mês ou o orçamento
  height: number;
  current: boolean;
};

export type YearChart = {
  bars: YearBar[];
  // Altura da linha do orçamento, na mesma escala; null sem orçamento
  budgetHeight: number | null;
};

export function yearChart({ months, budget }: CategoryDetail): YearChart {
  const scale = Math.max(0, budget ?? 0, ...months.map(({ total }) => total));
  const toHeight = (value: number) => (scale === 0 ? 0 : (value / scale) * 100);
  return {
    bars: months.map((month, index) => {
      const label = formatDate(month.month, 'shortMonth');
      return {
        ...month,
        label,
        initial: label.charAt(0),
        height: toHeight(month.total),
        current: index === months.length - 1,
      };
    }),
    budgetHeight: budget === null ? null : toHeight(budget),
  };
}

// "8,4% acima da média", "na média"; null sem média
export function averageLabel(total: number, average: number | null): string | null {
  if (average === null) return null;
  const difference = (total - average) / average;
  if (Math.abs(difference) < AVERAGE_TOLERANCE) return 'na média';
  return `${formatPercent(Math.abs(difference))} ${difference > 0 ? 'acima' : 'abaixo'} da média`;
}

// "113,4% do orçamento"
export function budgetUsageLabel(total: number, budget: number): string {
  return `${formatPercent(budget === 0 ? 0 : total / budget)} do orçamento`;
}

export type SubcategoryBar = CategoryDetail['subcategories'][number] & {
  // % do total da categoria no mês
  share: number;
};

export function subcategoryBars(detail: CategoryDetail): SubcategoryBar[] {
  const total = currentTotal(detail);
  return detail.subcategories.map((subcategory) => ({
    ...subcategory,
    share: total === 0 ? 0 : (subcategory.total / total) * 100,
  }));
}

// "1 lançamento", "6 lançamentos"
export function entryCountLabel(count: number): string {
  return count === 1 ? '1 lançamento' : `${count} lançamentos`;
}

// "4 compras" na despesa; "3 lançamentos" na receita
export function countLabel(count: number, type: CategoryType): string {
  if (type === 'INCOME') return entryCountLabel(count);
  return count === 1 ? '1 compra' : `${count} compras`;
}

// "R$ 124,65 por compra · última em 28 nov"
export function placeHint(place: CategoryDetail['places'][number], type: CategoryType): string {
  const average = formatBRL(Math.round(place.total / place.count), { sign: 'none' });
  const date = formatDate(place.lastDate, 'shortDayMonth');
  return type === 'EXPENSE'
    ? `${average} por compra · última em ${date}`
    : `${average} por lançamento · último em ${date}`;
}

// "R$ 900" sem centavos quando o valor é redondo, como no artboard
export function roundBRL(cents: number): string {
  return formatBRL(cents, { sign: 'none', withCents: cents % 100 !== 0 });
}

// O extrato do mês atual filtrado pela categoria (com as subcategorias)
export function statementHref(categoryId: string, today: IsoDate): string {
  const currentMonth = monthPeriod(today);
  const query = serializeStatementFilters(
    { ...defaultFilters(currentMonth), categoryIds: [categoryId] },
    currentMonth,
  );
  return `/transacoes?${query}`;
}
