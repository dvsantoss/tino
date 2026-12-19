import { formatBRL } from '@repo/shared';

import type { ReviewSummary } from '@/domains/imports/utils/import-review';
import { cn } from '@/shared/utils/cn';

type Cell = { label: string; mobileLabel: string; value: string; tone?: string; mobile: boolean };

// O resumo do ImportarConferir.dc.html; no celular, 4 contagens e a linha de entradas e saídas
export function ImportSummary({
  summary,
  isDesktop,
}: {
  summary: ReviewSummary;
  isDesktop: boolean;
}) {
  const income = `+${formatBRL(summary.income, { sign: 'none' })}`;
  const expense = `${summary.expense > 0 ? '−' : ''}${formatBRL(summary.expense, { sign: 'none' })}`;
  const cells: Cell[] = [
    { label: 'Linhas', mobileLabel: 'Linhas', value: String(summary.total), mobile: false },
    { label: 'Válidas', mobileLabel: 'Válidas', value: String(summary.valid), mobile: true },
    {
      label: 'Com aviso',
      mobileLabel: 'Aviso',
      value: String(summary.warnings),
      tone: 'text-caution',
      mobile: true,
    },
    {
      label: 'Com erro',
      mobileLabel: 'Erro',
      value: String(summary.errors),
      tone: 'text-alert',
      mobile: true,
    },
    {
      label: 'Duplicadas',
      mobileLabel: 'Duplic.',
      value: String(summary.duplicates),
      tone: 'text-muted',
      mobile: true,
    },
    { label: 'Entradas', mobileLabel: '', value: income, tone: 'text-positive', mobile: false },
    { label: 'Saídas', mobileLabel: '', value: expense, tone: 'text-alert', mobile: false },
  ];

  if (!isDesktop) {
    return (
      <>
        <dl className="grid grid-cols-4 gap-px border-b border-line bg-line">
          {cells
            .filter((cell) => cell.mobile)
            .map((cell) => (
              <div key={cell.label} className="flex flex-col bg-paper px-3 py-2.5">
                <dt className="type-label text-[9px]">{cell.mobileLabel}</dt>
                <dd className={cn('type-figure text-[20px]', cell.tone)}>{cell.value}</dd>
              </div>
            ))}
        </dl>
        <p className="flex justify-between border-b border-line px-5 py-2.5 font-mono text-[12px]">
          <span className="text-positive">
            <span className="sr-only">Entradas </span>
            {income}
          </span>
          <span className="text-alert">
            <span className="sr-only">Saídas </span>
            {expense}
          </span>
        </p>
      </>
    );
  }

  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] border-b border-line">
      {cells.map((cell, index) => (
        <div
          key={cell.label}
          className={cn('flex flex-col gap-0.5 px-4.5 py-3.5', index > 0 && 'border-l border-line')}
        >
          <dt className="type-label text-[10px]">{cell.label}</dt>
          <dd className={cn('type-figure text-[24px] tabular-nums', cell.tone)}>{cell.value}</dd>
        </div>
      ))}
    </dl>
  );
}
