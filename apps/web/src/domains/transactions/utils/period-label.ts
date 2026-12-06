import { formatDate, type Period } from '@repo/shared';

// "Dezembro 2026" no desktop, "Dez 2026" no celular
export function periodLabel({ start }: Period, short = false): string {
  const label = formatDate(start, short ? 'shortMonthYear' : 'monthYear');
  return label.charAt(0).toUpperCase() + label.slice(1);
}
