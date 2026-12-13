import { formatBRL, formatDate, monthKeyToDate } from '@repo/shared';
import Link from 'next/link';

import type { ProgressSummary } from '@/domains/budgets/utils/budget-progress';
import { StatCell } from '@/domains/dashboard/components/StatCell';
import { Money } from '@/shared/components/Money';

type FreeToSpendCellProps = {
  summary: ProgressSummary;
  isDesktop: boolean;
};

// Livre negativo: o rótulo diz que passou e o valor aparece sem sinal, em Alerta (como em Orçamentos)
function freeLabel({ phase, free, month }: ProgressSummary): string {
  const monthName = formatDate(monthKeyToDate(month), 'month');
  if (free < 0)
    return phase === 'past' ? `Passou do orçamento em ${monthName}` : 'Passou do orçamento';
  if (phase === 'past') return `Sobrou em ${monthName}`;
  return 'Livre para gastar';
}

function freeNote(summary: ProgressSummary, isDesktop: boolean): string | null {
  const { phase, dailyAllowance, lastDay, month } = summary;
  if (phase === 'past') return null;

  const until = formatDate(lastDay, 'numericDayMonth');
  const monthName = formatDate(monthKeyToDate(month), 'month');
  const daily = dailyAllowance === null ? null : formatBRL(dailyAllowance, { withCents: false });

  if (isDesktop) {
    const when = phase === 'current' ? `Até ${until}` : `Em ${monthName}`;
    return daily ? `${when} · cerca de ${daily} por dia` : when;
  }
  const when = phase === 'current' ? `até ${until}` : `em ${monthName}`;
  return daily ? `~${daily}/dia ${when}` : when;
}

export function FreeToSpendCell({ summary, isDesktop }: FreeToSpendCellProps) {
  if (!summary.hasBudget) {
    return (
      <StatCell
        label="Livre para gastar"
        highlighted
        isDesktop={isDesktop}
        value={<span className="text-[17px] md:text-[20px]">Sem orçamento</span>}
        note={
          <Link href={`/orcamentos?mes=${summary.month}`} className="focus-ring underline">
            Criar orçamento →
          </Link>
        }
      />
    );
  }

  return (
    <StatCell
      label={freeLabel(summary)}
      highlighted
      isDesktop={isDesktop}
      value={<Money cents={Math.abs(summary.free)} tone={summary.free < 0 ? 'alert' : 'neutral'} />}
      note={freeNote(summary, isDesktop)}
    />
  );
}
