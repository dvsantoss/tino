'use client';

import { formatDate, type CategoryType } from '@repo/shared';

import { CategoryTooltip } from '@/domains/categories/components/CategoryTooltip';
import { useActiveItem } from '@/domains/categories/hooks/useActiveItem';
import type { CategoryDetail } from '@/domains/categories/services/categories';
import { countLabel, placeHint } from '@/domains/categories/utils/category-detail';
import { Money } from '@/shared/components/Money';

type TopPlacesProps = { detail: CategoryDetail; type: CategoryType };

// "Onde mais gastou": maiores destinos do mês pela descrição
export function TopPlaces({ detail, type }: TopPlacesProps) {
  const { activeIndex, containerRef, itemProps } = useActiveItem<HTMLUListElement>();

  return (
    <section
      aria-labelledby="top-places-title"
      className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5"
    >
      <h2 id="top-places-title" className="type-section-title mb-1.5">
        Onde mais gastou
      </h2>
      {detail.places.length === 0 ? (
        <p className="type-body text-muted">
          Nenhum lançamento em {formatDate(detail.month, 'month')}.
        </p>
      ) : (
        <ul ref={containerRef} className="flex flex-col">
          {detail.places.map((place, index) => {
            const hint = placeHint(place, type);
            return (
              <li
                key={place.description}
                {...itemProps(index)}
                className="relative flex justify-between gap-2 border-b border-surface-active py-2"
              >
                <span className="min-w-0">
                  {place.description}{' '}
                  <span className="type-note text-muted">· {countLabel(place.count, type)}</span>
                </span>
                <Money cents={place.total} className="type-data" />
                <span className="sr-only">{hint}</span>
                {activeIndex === index && (
                  <CategoryTooltip
                    title={place.description}
                    lines={[hint]}
                    className="bottom-full left-0 mb-1"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
