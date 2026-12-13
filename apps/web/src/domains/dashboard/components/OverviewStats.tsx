import { formatDate, monthKeyToDate } from '@repo/shared';

import type { ProgressSummary } from '@/domains/budgets/utils/budget-progress';
import { FreeToSpendCell } from '@/domains/dashboard/components/FreeToSpendCell';
import { StatCell } from '@/domains/dashboard/components/StatCell';
import type { DashboardOverview } from '@/domains/dashboard/services/dashboard';
import {
  compareWithPrevious,
  type ComparisonTone,
  type FlowKind,
} from '@/domains/dashboard/utils/month-comparison';
import { formatPercent } from '@/domains/dashboard/utils/percent';
import { averageSavingsRate, savingsRate } from '@/domains/dashboard/utils/savings-rate';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

type OverviewStatsProps = {
  overview: DashboardOverview;
  summary: ProgressSummary;
  isDesktop: boolean;
};

const TONE_CLASSES: Record<ComparisonTone, string> = {
  positive: 'text-positive',
  alert: 'text-alert',
  neutral: 'text-muted',
};

const NO_PREVIOUS: Record<FlowKind, string> = {
  income: 'Sem receitas em',
  expense: 'Sem despesas em',
};

function FlowCell({
  flow,
  current,
  previous,
  previousMonth,
  isDesktop,
}: {
  flow: FlowKind;
  current: number;
  previous: number;
  previousMonth: string;
  isDesktop: boolean;
}) {
  const comparison = compareWithPrevious(current, previous, flow);
  const label = flow === 'income' ? 'Receitas' : 'Despesas';

  if (comparison.kind === 'no-previous') {
    return (
      <StatCell
        label={label}
        isDesktop={isDesktop}
        value={<Money cents={current} withCents={isDesktop} />}
        note={`${NO_PREVIOUS[flow]} ${previousMonth}`}
      />
    );
  }

  const { direction, percent, tone } = comparison;
  const note = (
    <>
      {direction !== 'flat' && <span aria-hidden="true">{direction === 'up' ? '↑' : '↓'} </span>}
      {direction !== 'flat' && (
        <span className="sr-only">{direction === 'up' ? 'Subiu ' : 'Caiu '}</span>
      )}
      {formatPercent(percent)}
      {isDesktop && ` vs ${previousMonth}`}
    </>
  );

  return (
    <StatCell
      label={label}
      isDesktop={isDesktop}
      value={<Money cents={current} withCents={isDesktop} />}
      note={note}
      noteClassName={TONE_CLASSES[tone]}
    />
  );
}

export function OverviewStats({ overview, summary, isDesktop }: OverviewStatsProps) {
  const previous = overview.history.at(-1);
  const previousMonth = previous ? formatDate(monthKeyToDate(previous.month), 'month') : '';
  const monthName = formatDate(monthKeyToDate(overview.month), 'month');
  const rate = savingsRate(overview.income, overview.expense);
  const average = averageSavingsRate(overview.history);
  const averageNote =
    average === null
      ? null
      : isDesktop
        ? `Média dos últimos 6 meses: ${formatPercent(average)}`
        : `média ${formatPercent(average)}`;

  return (
    <section
      aria-label={`Resumo de ${monthName}`}
      className={cn(
        'grid border-y border-line',
        isDesktop
          ? 'grid-cols-[repeat(auto-fit,minmax(210px,1fr))] [&>*+*]:border-l [&>*+*]:border-line'
          : 'grid-cols-2 gap-px bg-line',
      )}
    >
      <FlowCell
        flow="income"
        current={overview.income}
        previous={previous?.income ?? 0}
        previousMonth={previousMonth}
        isDesktop={isDesktop}
      />
      <FlowCell
        flow="expense"
        current={overview.expense}
        previous={previous?.expense ?? 0}
        previousMonth={previousMonth}
        isDesktop={isDesktop}
      />
      <StatCell
        label={isDesktop ? 'Taxa de poupança' : 'Poupança'}
        isDesktop={isDesktop}
        value={rate === null ? '—' : formatPercent(rate)}
        note={averageNote}
      />
      <FreeToSpendCell summary={summary} isDesktop={isDesktop} />
    </section>
  );
}
