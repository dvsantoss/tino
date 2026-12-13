import { formatDate, monthKeyToDate, monthWindowEnd, type MonthKey } from '@repo/shared';

// O celular mostra 6 dos 12 meses, como o artboard
export const MOBILE_TREND_MONTHS = 6;

// No celular, os 6 meses até o atual, andando o mínimo para incluir o escolhido (como a janela da API)
export function visibleMonths<T extends { month: MonthKey }>(
  months: T[],
  isDesktop: boolean,
  selected: MonthKey,
  current: MonthKey,
): T[] {
  if (isDesktop) return months;
  const end = monthWindowEnd(selected, current, MOBILE_TREND_MONTHS);
  const last = months.findIndex((item) => item.month === end);
  if (last < 0) return months.slice(-MOBILE_TREND_MONTHS);
  return months.slice(Math.max(last - MOBILE_TREND_MONTHS + 1, 0), last + 1);
}

// "nov 26" no mês destacado do desktop; "dez" nos outros e no celular
export function monthAxisLabel(month: MonthKey, isSelected: boolean, isDesktop: boolean): string {
  const label = formatDate(monthKeyToDate(month), 'shortMonth');
  return isSelected && isDesktop ? `${label} ${month.slice(2, 4)}` : label;
}

// Coluna sob uma posição horizontal (px) num gráfico de `width` px com `count` colunas iguais
export function columnAt(offsetX: number, width: number, count: number): number {
  if (count <= 1 || width <= 0) return 0;
  return Math.min(Math.max(Math.floor((offsetX / width) * count), 0), count - 1);
}
