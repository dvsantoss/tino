import { formatBRL } from '@repo/shared';

import type { ProgressPhase } from '@/domains/budgets/utils/budget-progress';
import type { DashboardOverview } from '@/domains/dashboard/services/dashboard';
import { balanceVariation } from '@/domains/dashboard/utils/balance-variation';
import { accountCountLabel } from '@/domains/dashboard/utils/overview-labels';
import { formatPercent } from '@/domains/dashboard/utils/percent';
import { Money } from '@/shared/components/Money';

type BalanceHeroProps = {
  overview: DashboardOverview;
  phase: ProgressPhase;
};

export function BalanceHero({ overview, phase }: BalanceHeroProps) {
  const { end } = overview.balance;
  const variation = balanceVariation(overview, phase);

  return (
    <section
      aria-label="Saldo"
      // No desktop, o espaçamento é do OverviewHero, que põe o gráfico ao lado
      className="flex flex-col gap-1.5 max-md:px-5 max-md:pt-6 max-md:pb-2"
    >
      <h2 className="type-label">Saldo total · {accountCountLabel(overview.accountIds.length)}</h2>
      <p className="flex items-baseline gap-1.5 md:gap-2">
        <span className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-muted md:text-[28px]">
          {end < 0 && <span className="text-alert">−</span>}R$
        </span>
        <span className="font-mono text-[48px] leading-none font-medium tracking-[-0.02em] tabular-nums md:text-[64px]">
          {formatBRL(Math.abs(end), { withSymbol: false })}
        </span>
      </p>
      {variation && <BalanceVariationLine variation={variation} />}
    </section>
  );
}

function BalanceVariationLine({
  variation,
}: {
  variation: NonNullable<ReturnType<typeof balanceVariation>>;
}) {
  const { direction, amount, percent, suffix } = variation;

  if (direction === 'flat') {
    return <p className="text-[13px] text-muted md:text-sm">Sem variação {suffix}</p>;
  }

  const up = direction === 'up';
  return (
    <p className={`text-[13px] md:text-sm ${up ? 'text-positive' : 'text-alert'}`}>
      <span aria-hidden="true">{up ? '↑' : '↓'} </span>
      <span className="sr-only">{up ? 'Subiu ' : 'Caiu '}</span>
      <Money cents={amount} />
      {percent !== null && ` (${formatPercent(Math.abs(percent))})`} {suffix}
    </p>
  );
}
