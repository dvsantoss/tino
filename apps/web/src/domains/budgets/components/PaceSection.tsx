import { formatBRL, formatDate, monthKeyToDate } from '@repo/shared';

import { PaceChart } from '@/domains/budgets/components/PaceChart';
import { formatPercent } from '@/domains/budgets/components/BudgetTable';
import type { ProgressSummary } from '@/domains/budgets/utils/budget-progress';
import type { PaceChartData } from '@/domains/budgets/utils/pace-chart';
import { Button } from '@/shared/components/Button';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

type PaceSectionProps = {
  summary: ProgressSummary;
  chart: PaceChartData;
  isDesktop: boolean;
  canCopy: boolean;
  onCopy: () => void;
  onEdit: () => void;
};

// Livre negativo: o rótulo diz que passou e o valor aparece sem sinal, em Alerta
function freeLabel({ phase, free, month, lastDay }: ProgressSummary): string {
  const monthName = formatDate(monthKeyToDate(month), 'month');
  if (free < 0)
    return phase === 'current' ? 'Passou do orçamento em' : `Passou do orçamento em ${monthName}`;
  if (phase === 'past') return `Sobrou em ${monthName}`;
  if (phase === 'future') return `Livre para gastar em ${monthName}`;
  return `Livre para gastar até ${formatDate(lastDay, 'numericDayMonth')}`;
}

export function PaceSection({
  summary,
  chart,
  isDesktop,
  canCopy,
  onCopy,
  onEdit,
}: PaceSectionProps) {
  const monthName = formatDate(monthKeyToDate(summary.month), 'month');

  if (!summary.hasBudget) {
    return (
      <section
        aria-label="Ritmo do mês"
        className="flex flex-col items-start gap-3 border-b border-line px-5 py-5.5 md:px-8 md:py-8"
      >
        <p className="type-body text-prose">
          Defina o orçamento de {monthName} para ver quanto ainda pode gastar.
        </p>
        <div className="flex flex-wrap gap-2">
          {canCopy && <Button onClick={onCopy}>Copiar do mês anterior</Button>}
          <Button variant="primary" onClick={onEdit}>
            Editar orçamento
          </Button>
        </div>
      </section>
    );
  }

  const { free, dailyAllowance, paceDiff } = summary;
  const isOver = free < 0;
  const cards = isDesktop
    ? [
        { label: 'Orçado', cents: summary.budgeted },
        { label: 'Gasto', cents: summary.spent },
        { label: 'Comprometido', cents: summary.committed },
        ...(summary.idealToDate === null
          ? []
          : [{ label: 'Ideal até hoje', cents: summary.idealToDate }]),
      ]
    : null;

  const sentence = (
    <>
      {dailyAllowance !== null && (
        <>
          Cerca de{' '}
          <span className="font-mono">{formatBRL(dailyAllowance, { withCents: false })}</span> por
          dia.{' '}
        </>
      )}
      {paceDiff !== null &&
        (paceDiff === 0 ? (
          'Você está no ritmo ideal.'
        ) : (
          <>
            Você está{' '}
            <Money
              cents={Math.abs(paceDiff)}
              withCents={isDesktop}
              tone={paceDiff > 0 ? 'alert' : 'neutral'}
              className="font-mono"
            />{' '}
            {paceDiff > 0 ? 'acima' : 'abaixo'} do ritmo ideal.
          </>
        ))}
    </>
  );
  const hasSentence = dailyAllowance !== null || paceDiff !== null;

  const figure = (
    <div className="flex flex-col gap-2 md:max-w-130">
      <span className="type-label">{freeLabel(summary)}</span>
      <div className="flex items-baseline gap-1.5 md:gap-2">
        <span className="type-figure text-[22px] text-muted md:text-[28px]">R$</span>
        <span
          data-testid="free-amount"
          className={cn('type-figure text-[52px] md:text-[64px]', isOver && 'text-alert')}
        >
          {formatBRL(Math.abs(free), { withSymbol: false })}
        </span>
      </div>
      {hasSentence && <p className="text-[13px] leading-[1.6] text-prose md:text-sm">{sentence}</p>}
    </div>
  );

  if (!isDesktop) {
    const usedPercent = summary.budgeted > 0 ? summary.spent / summary.budgeted : 0;
    const mobileCards = [
      {
        label: 'Orçado',
        value: formatBRL(summary.budgeted, { withSymbol: false, withCents: false }),
      },
      { label: 'Gasto', value: formatBRL(summary.spent, { withSymbol: false, withCents: false }) },
      { label: 'Usado', value: formatPercent(usedPercent) },
    ];
    return (
      <>
        <section
          aria-label="Ritmo do mês"
          className="flex flex-col gap-2 border-b border-line px-5 py-5.5"
        >
          {figure}
          <PaceChart key={summary.month} chart={chart} budgeted={summary.budgeted} compact />
        </section>
        <section
          aria-label="Totais"
          className="grid grid-cols-3 gap-px border-b border-line bg-line"
        >
          {mobileCards.map((card, index) => (
            <div
              key={card.label}
              className={cn(
                'flex flex-col gap-0.5 bg-paper py-3 pr-3.5',
                index === 0 ? 'pl-5' : 'pl-3.5',
              )}
            >
              <span className="type-label text-[10px]">{card.label}</span>
              <span className="type-figure text-lg">{card.value}</span>
            </div>
          ))}
        </section>
      </>
    );
  }

  return (
    <section
      aria-label="Ritmo do mês"
      className="flex flex-col gap-6 border-b border-line px-8 pt-8 pb-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        {figure}
        <dl className="flex flex-wrap border border-l-0 border-line">
          {cards?.map((card) => (
            <div key={card.label} className="flex flex-col gap-1 border-l border-line px-6 py-4.5">
              <dt className="type-label">{card.label}</dt>
              <dd className="type-figure text-[26px]">
                <Money cents={card.cents} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <PaceChart key={summary.month} chart={chart} budgeted={summary.budgeted} />
    </section>
  );
}
