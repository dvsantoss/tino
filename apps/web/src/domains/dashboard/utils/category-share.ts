import { formatPercent } from '@/domains/dashboard/utils/percent';

// tenths = desktop ("38,3%"); integer = celular ("38%")
export type SharePrecision = 'tenths' | 'integer';

// Parte que arredondaria a zero sem ser zero vira "< 0,1%" ou "< 1%"
export function formatCategoryShare(share: number, precision: SharePrecision): string {
  if (precision === 'integer') {
    const rounded = Math.round(share * 100);
    return rounded === 0 && share > 0 ? '< 1%' : `${rounded}%`;
  }
  return Math.round(share * 1000) === 0 && share > 0 ? '< 0,1%' : formatPercent(share);
}
