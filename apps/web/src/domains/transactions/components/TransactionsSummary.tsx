import { formatBRL } from '@repo/shared';

import type { TransactionsSummary as Summary } from '@/domains/transactions/services/transactions';
import { countLabel } from '@/domains/transactions/utils/transaction-display';
import { cn } from '@/shared/utils/cn';

type TransactionsSummaryProps = {
  summary: Summary;
  isDesktop: boolean;
};

type Column = {
  label: string;
  cents: number;
  // "+" explícito, como em Entradas
  alwaysSigned?: boolean;
  toneClass?: string;
  count: string;
};

// Fechar o mês "no azul" ou "no vermelho"; zerado fica neutro
function resultToneClass(cents: number): string | undefined {
  if (cents > 0) return 'text-surplus';
  if (cents < 0) return 'text-alert';
  return undefined;
}

// O resumo é do período inteiro; transferência fica fora de Entradas e Saídas
export function TransactionsSummary({ summary, isDesktop }: TransactionsSummaryProps) {
  const { income, expense, incomeCount, expenseCount, transferCount } = summary;
  const transactionCount = incomeCount + expenseCount + transferCount;
  const result = income - expense;

  const columns: Column[] = [
    {
      label: 'Entradas',
      cents: income,
      alwaysSigned: true,
      toneClass: 'text-positive',
      count: countLabel(incomeCount, 'lançamento', 'lançamentos'),
    },
    {
      label: 'Saídas',
      cents: -expense,
      toneClass: 'text-alert',
      count: countLabel(expenseCount, 'lançamento', 'lançamentos'),
    },
    {
      label: 'Resultado',
      cents: result,
      toneClass: resultToneClass(result),
      count: `${countLabel(transactionCount, 'transação', 'transações')} · ${countLabel(transferCount, 'transferência', 'transferências')}`,
    },
  ];

  if (!isDesktop) {
    // No celular, reais inteiros e sem "R$", como no artboard
    return (
      <section
        aria-label="Resumo"
        className="mt-3.5 grid grid-cols-3 gap-px border-y border-line bg-line"
      >
        {columns.map((column, index) => (
          <div
            key={column.label}
            className={cn(
              'flex flex-col gap-0.5 bg-paper py-3 pr-3.5',
              index === 0 ? 'pl-5' : 'pl-3.5',
            )}
          >
            <span className="type-label text-[10px]">{column.label}</span>
            <span className={cn('type-figure text-[18px]', column.toneClass)}>
              {formatBRL(column.cents, {
                sign: column.alwaysSigned ? 'always' : 'auto',
                withCents: false,
                withSymbol: false,
              })}
            </span>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label="Resumo"
      className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] border-b border-line"
    >
      {columns.map((column, index) => (
        <div
          key={column.label}
          className={cn('flex flex-col gap-1.5 px-8 py-5', index > 0 && 'border-l border-line')}
        >
          <span className="type-label text-[12px]">{column.label}</span>
          <span className={cn('type-figure text-[34px]', column.toneClass)}>
            {formatBRL(column.cents, { sign: column.alwaysSigned ? 'always' : 'auto' })}
          </span>
          <span className="type-note text-muted">{column.count}</span>
        </div>
      ))}
    </section>
  );
}
