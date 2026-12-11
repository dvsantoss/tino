import {
  BUDGET_COPY_MONTHS,
  formatBRL,
  formatDate,
  monthKeyToDate,
  shiftMonthKey,
  type MonthKey,
} from '@repo/shared';

import type { MonthSummary } from '@/domains/budgets/services/budgets';

export type CopyTileStatus = 'empty' | 'has' | 'will-receive' | 'will-keep' | 'will-replace';

export type CopyTile = {
  month: MonthKey;
  selected: boolean;
  hasBudget: boolean;
  status: CopyTileStatus;
  statusLabel: string;
};

export const COPY_SHORTCUTS = [
  { label: 'Só este mês', count: 1 },
  { label: 'Próximos 3', count: 3 },
  { label: 'Próximos 6', count: 6 },
  { label: 'Todos', count: BUDGET_COPY_MONTHS },
] as const;

// Do mês da tela aos 11 seguintes
export function copyGridMonths(screenMonth: MonthKey): MonthKey[] {
  return Array.from({ length: BUDGET_COPY_MONTHS }, (_, index) =>
    shiftMonthKey(screenMonth, index),
  );
}

export function selectFirst(months: MonthKey[], count: number): Set<MonthKey> {
  return new Set(months.slice(0, count));
}

export function toggleMonth(selected: Set<MonthKey>, month: MonthKey): Set<MonthKey> {
  const next = new Set(selected);
  if (next.has(month)) next.delete(month);
  else next.add(month);
  return next;
}

// "R$ 4.300" quando não há centavos, como no artboard
function shortBRL(cents: number): string {
  return formatBRL(cents, { withCents: cents % 100 !== 0 });
}

function statusOf(selected: boolean, hasBudget: boolean, replace: boolean): CopyTileStatus {
  if (!selected) return hasBudget ? 'has' : 'empty';
  if (!hasBudget) return 'will-receive';
  return replace ? 'will-replace' : 'will-keep';
}

export function buildCopyTiles(
  months: MonthKey[],
  summaries: MonthSummary[],
  selected: Set<MonthKey>,
  replace: boolean,
): CopyTile[] {
  const totals = new Map(summaries.map((summary) => [summary.month, summary]));

  return months.map((month) => {
    const summary = totals.get(month);
    const hasBudget = (summary?.categoryCount ?? 0) > 0;
    const status = statusOf(selected.has(month), hasBudget, replace);
    const statusLabel = {
      empty: 'sem orçamento',
      has: `já tem · ${shortBRL(summary?.total ?? 0)}`,
      'will-receive': 'vai receber',
      'will-keep': 'mantém o atual',
      'will-replace': 'vai substituir',
    }[status];
    return { month, selected: selected.has(month), hasBudget, status, statusLabel };
  });
}

// Meses que de fato recebem valores: os vazios, e os com orçamento se for substituir
export function effectiveMonths(tiles: CopyTile[]): MonthKey[] {
  return tiles
    .filter((tile) => tile.status === 'will-receive' || tile.status === 'will-replace')
    .map((tile) => tile.month);
}

export function monthCountLabel(count: number): string {
  return count === 1 ? '1 mês' : `${count} meses`;
}

export function copySummary(tiles: CopyTile[], replace: boolean): string {
  const selected = tiles.filter((tile) => tile.selected);
  if (!selected.length) return 'Nenhum mês selecionado';

  const withBudget = selected.filter((tile) => tile.hasBudget).length;
  const base =
    selected.length === 1 ? '1 mês selecionado' : `${selected.length} meses selecionados`;
  if (!withBudget) return base;

  const one = withBudget === 1;
  const detail = replace
    ? one
      ? 'será substituído'
      : 'serão substituídos'
    : one
      ? 'já tem e será mantido'
      : 'já têm e serão mantidos';
  return `${base} · ${withBudget} ${detail}`;
}

// "DEZ/26"
export function shortMonthLabel(month: MonthKey): string {
  return `${formatDate(monthKeyToDate(month), 'shortMonth')}/${month.slice(2, 4)}`.toUpperCase();
}
