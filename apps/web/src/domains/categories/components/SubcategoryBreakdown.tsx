'use client';

import { CategoryTooltip } from '@/domains/categories/components/CategoryTooltip';
import { useActiveItem } from '@/domains/categories/hooks/useActiveItem';
import type { Category, CategoryDetail } from '@/domains/categories/services/categories';
import { entryCountLabel, subcategoryBars } from '@/domains/categories/utils/category-detail';
import { Money } from '@/shared/components/Money';
import { formatPercent } from '@/shared/utils/percent';

type SubcategoryBreakdownProps = { detail: CategoryDetail; category: Category };

// Valor de cada subcategoria no mês, com a barra proporcional ao total da categoria
export function SubcategoryBreakdown({ detail, category }: SubcategoryBreakdownProps) {
  const { activeIndex, containerRef, itemProps } = useActiveItem<HTMLUListElement>();
  const bars = subcategoryBars(detail);
  if (bars.length === 0) return null;

  return (
    <section
      aria-labelledby="subcategories-title"
      className="flex min-w-0 flex-[1_1_260px] flex-col gap-3"
    >
      <h2 id="subcategories-title" className="type-section-title">
        Subcategorias
      </h2>
      <ul ref={containerRef} className="flex flex-col gap-3">
        {bars.map((bar, index) => {
          const hint = `${formatPercent(bar.share / 100)} de ${category.name} · ${entryCountLabel(bar.count)}`;
          return (
            <li
              key={bar.id ?? 'direct'}
              {...itemProps(index)}
              className="relative flex flex-col gap-1.5"
            >
              <div className="flex justify-between gap-2">
                <span className="min-w-0">{bar.name}</span>
                <Money cents={bar.total} className="type-data" />
              </div>
              <div aria-hidden="true" className="h-1.5 bg-surface-active">
                <div
                  className="h-full origin-left animate-grow-x motion-reduce:animate-none"
                  style={{ width: `${bar.share}%`, backgroundColor: category.color }}
                />
              </div>
              <span className="sr-only">{hint}</span>
              {activeIndex === index && (
                <CategoryTooltip
                  title={bar.name}
                  lines={[hint]}
                  className="bottom-full left-0 mb-1"
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
