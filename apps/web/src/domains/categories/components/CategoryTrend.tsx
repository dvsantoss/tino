'use client';

import { formatBRL, formatDate, type CategoryType } from '@repo/shared';

import { CategoryTooltip } from '@/domains/categories/components/CategoryTooltip';
import { useActiveItem } from '@/domains/categories/hooks/useActiveItem';
import type { CategoryDetail } from '@/domains/categories/services/categories';
import {
  comparisonLabel,
  monthComparison,
  shareLabel,
  typeShare,
  typeTotalLabel,
  type ComparisonTone,
} from '@/domains/categories/utils/category-detail';
import { cn } from '@/shared/utils/cn';

const TONE_CLASSES: Record<ComparisonTone, string> = {
  alert: 'text-alert',
  positive: 'text-positive',
  muted: 'text-muted',
};

// "↑ 12,8% vs outubro · 23,7% dos seus gastos"; some no mês sem lançamentos
export function CategoryTrend({ detail, type }: { detail: CategoryDetail; type: CategoryType }) {
  const { activeIndex, containerRef, itemProps } = useActiveItem<HTMLParagraphElement>();
  const share = typeShare(detail);
  if (share === null) return null;

  const comparison = monthComparison(detail, type);
  const text = [comparison && comparisonLabel(comparison), shareLabel(share, type)]
    .filter(Boolean)
    .join(' · ');
  const hint = [
    comparison &&
      `${formatDate(comparison.previousMonth, 'month')}: ${formatBRL(comparison.previousTotal, { sign: 'none' })}`,
    `${typeTotalLabel(type, detail.month)}: ${formatBRL(detail.typeMonthTotal, { sign: 'none' })}`,
  ].filter((line): line is string => Boolean(line));

  return (
    <p
      ref={containerRef}
      {...itemProps(0)}
      className={cn('type-data relative self-start', TONE_CLASSES[comparison?.tone ?? 'muted'])}
    >
      {text}
      <span className="sr-only">. {hint.join('. ')}.</span>
      {activeIndex === 0 && (
        <CategoryTooltip
          title={formatDate(detail.month, 'monthYear')}
          lines={hint}
          className="top-full left-0 mt-2"
        />
      )}
    </p>
  );
}
