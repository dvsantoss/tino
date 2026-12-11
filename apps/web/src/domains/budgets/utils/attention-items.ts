import {
  formatBRL,
  formatDate,
  monthKeyToDate,
  parseIsoDate,
  shiftMonthKey,
  type IsoDate,
} from '@repo/shared';

import type { BudgetProgress, Commitment } from '@/domains/budgets/services/budgets';
import type { ProgressSummary } from '@/domains/budgets/utils/budget-progress';
import type { BudgetRow } from '@/domains/budgets/utils/budget-rows';

export type AttentionTone = 'alert' | 'caution' | 'muted';

export type AttentionItem = { key: string; tag: string; tone: AttentionTone; text: string };

const percentText = (percent: number) => `${Math.round(percent * 100)}%`;

// "já usou 0%" não diz nada: sem gasto, diz que não houve; com gasto pequeno, "menos de 1%"
function usageText(name: string, percent: number): string {
  if (percent === 0) return `${name} ainda não teve gasto.`;
  if (Math.round(percent * 100) === 0) return `${name} já usou menos de 1%.`;
  return `${name} já usou ${percentText(percent)}.`;
}
const dayMonth = (date: IsoDate) => formatDate(date, 'numericDayMonth');
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const ATTENTION_MESSAGES = {
  over: (name: string, excess: number, daysAhead: number | null) => {
    const base = `${name} passou ${formatBRL(excess)} do orçamento`;
    if (daysAhead === null) return `${base}.`;
    if (daysAhead === 0) return `${base}, no último dia do mês.`;
    const days = daysAhead === 1 ? '1 dia' : `${daysAhead} dias`;
    return `${base}, com ${days} ainda pela frente.`;
  },
  willExceedOne: (name: string, percent: number, commitment: Commitment, excess: number) =>
    `${usageText(name, percent)} ${commitment.description} de ${formatBRL(commitment.amount)} vence dia ${parseIsoDate(commitment.date).day} e vai estourar em ${formatBRL(excess)}.`,
  willExceedMany: (name: string, percent: number, committed: number, excess: number) =>
    `${usageText(name, percent)} ${formatBRL(committed)} já lançados vão estourar em ${formatBRL(excess)}.`,
  caution: (name: string, percent: number) => `${name} em ${percentText(percent)}.`,
  noBudgetOne: (name: string, committed: number, date: IsoDate) =>
    `${name} tem ${formatBRL(committed)} lançados para ${dayMonth(date)} e não tem orçamento.`,
  noBudgetMany: (name: string, committed: number, count: number, lastDate: IsoDate) =>
    `${name} tem ${formatBRL(committed)} em ${count} lançamentos até ${dayMonth(lastDate)} e não tem orçamento.`,
  nextMonth: (monthName: string, committed: number) =>
    `${capitalize(monthName)} já tem ${formatBRL(committed)} comprometidos.`,
  empty: (monthName: string) => `Nada pede atenção em ${monthName}.`,
  reminder:
    'Comprometido são despesas já lançadas com data futura. Se uma não for acontecer, exclua-a em Transações.',
} as const;

// Ordem: passou, vai passar, entre 90% e 100%, sem orçamento com lançamento e o próximo mês
export function buildAttentionItems(
  rows: BudgetRow[],
  progress: Pick<BudgetProgress, 'commitments' | 'nextMonthCommitted'>,
  summary: Pick<ProgressSummary, 'phase' | 'month' | 'daysLeft'>,
): AttentionItem[] {
  const commitmentsOf = (categoryId: string) =>
    progress.commitments.filter((item) => item.categoryId === categoryId);
  const daysAhead = summary.phase === 'current' ? summary.daysLeft - 1 : null;
  const budgeted = rows.filter(
    (row): row is BudgetRow & { amount: number; percent: number } =>
      row.amount !== null && row.percent !== null,
  );
  const willExceed = (row: (typeof budgeted)[number]) =>
    row.spent <= row.amount && row.spent + row.committed > row.amount;

  const over = budgeted
    .filter((row) => row.spent > row.amount)
    .map((row) => ({
      key: `over-${row.category.id}`,
      tag: 'PASSOU',
      tone: 'alert' as const,
      text: ATTENTION_MESSAGES.over(row.category.name, row.spent - row.amount, daysAhead),
    }));

  const exceeding = budgeted.filter(willExceed).map((row) => {
    const commitments = commitmentsOf(row.category.id);
    const excess = row.spent + row.committed - row.amount;
    return {
      key: `will-exceed-${row.category.id}`,
      tag: 'VAI PASSAR',
      tone: 'caution' as const,
      text:
        commitments.length === 1
          ? ATTENTION_MESSAGES.willExceedOne(
              row.category.name,
              row.percent,
              commitments[0]!,
              excess,
            )
          : ATTENTION_MESSAGES.willExceedMany(
              row.category.name,
              row.percent,
              row.committed,
              excess,
            ),
    };
  });

  const caution = budgeted
    .filter((row) => row.level === 'caution' && !willExceed(row))
    .map((row) => ({
      key: `caution-${row.category.id}`,
      tag: percentText(row.percent),
      tone: 'caution' as const,
      text: ATTENTION_MESSAGES.caution(row.category.name, row.percent),
    }));

  const noBudget = rows
    .filter((row) => row.amount === null && row.committed > 0)
    .map((row) => {
      const commitments = commitmentsOf(row.category.id);
      const last = commitments.at(-1);
      return {
        key: `no-budget-${row.category.id}`,
        tag: 'SEM ORÇAMENTO',
        tone: 'muted' as const,
        text:
          commitments.length > 1 && last
            ? ATTENTION_MESSAGES.noBudgetMany(
                row.category.name,
                row.committed,
                commitments.length,
                last.date,
              )
            : ATTENTION_MESSAGES.noBudgetOne(
                row.category.name,
                row.committed,
                last?.date ?? monthKeyToDate(summary.month),
              ),
      };
    });

  const nextMonth =
    summary.phase === 'current' && progress.nextMonthCommitted > 0
      ? [
          {
            key: 'next-month',
            tag: 'PRÓXIMO MÊS',
            tone: 'muted' as const,
            text: ATTENTION_MESSAGES.nextMonth(
              formatDate(monthKeyToDate(shiftMonthKey(summary.month, 1)), 'month'),
              progress.nextMonthCommitted,
            ),
          },
        ]
      : [];

  return [...over, ...exceeding, ...caution, ...noBudget, ...nextMonth];
}
