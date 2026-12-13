import type { TrendMonth } from '@/domains/dashboard/services/dashboard';
import type { CategoryStack, CategorySeries } from '@/domains/dashboard/utils/category-stacks';
import type { TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';
import { periodMonthLabel } from '@/domains/dashboard/utils/overview-labels';
import { Money } from '@/shared/components/Money';

type TrendTableProps = {
  chart: TrendChartType;
  months: TrendMonth[];
  series: CategorySeries[];
  stacks: CategoryStack[];
};

const CAPTIONS: Record<TrendChartType, string> = {
  'income-expense': 'Receitas e despesas por mês',
  balance: 'Saldo no fim de cada mês',
  categories: 'Despesas por categoria em cada mês',
};

// Os valores do gráfico para leitor de tela: o desenho é decorativo
export function TrendTable({ chart, months, series, stacks }: TrendTableProps) {
  const headers = {
    'income-expense': ['Receitas', 'Despesas'],
    balance: ['Saldo'],
    categories: [...series.map((item) => item.name), 'Total'],
  }[chart];

  function cells(index: number): (number | null)[] {
    const month = months[index]!;
    if (chart === 'income-expense') return [month.income, month.expense];
    if (chart === 'balance') return [month.balance];
    const stack = stacks[index]!;
    return [
      ...series.map(
        (item) => stack.segments.find((segment) => segment.seriesId === item.id)?.amount ?? 0,
      ),
      stack.total,
    ];
  }

  return (
    <table className="sr-only">
      <caption>{CAPTIONS[chart]}</caption>
      <thead>
        <tr>
          <th scope="col">Mês</th>
          {headers.map((header) => (
            <th key={header} scope="col">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {months.map((month, index) => (
          <tr key={month.month}>
            <th scope="row">{periodMonthLabel(month.month)}</th>
            {cells(index).map((cents, cell) => (
              <td key={cell}>{cents === null ? 'Sem saldo ainda' : <Money cents={cents} />}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
