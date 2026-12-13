'use client';

import { formatDate, today } from '@repo/shared';
import Link from 'next/link';
import { Fragment } from 'react';

import { CategoryTrend } from '@/domains/categories/components/CategoryTrend';
import { CategoryYearChart } from '@/domains/categories/components/CategoryYearChart';
import { SubcategoryBreakdown } from '@/domains/categories/components/SubcategoryBreakdown';
import { TopPlaces } from '@/domains/categories/components/TopPlaces';
import { useCategoryDetail } from '@/domains/categories/hooks/useCategoryDetail';
import type { Category } from '@/domains/categories/services/categories';
import { statementHref } from '@/domains/categories/utils/category-detail';
import { Button } from '@/shared/components/Button';
import { Money } from '@/shared/components/Money';

type CategoryDetailProps = {
  category: Category;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
};

// Link com o visual do Button secundário (md)
const LINK_BUTTON_CLASSES =
  'focus-ring inline-flex h-9 items-center gap-2 border border-line bg-paper px-3 text-ink hover:bg-surface';

export function CategoryDetail({ category, onEdit, onDelete }: CategoryDetailProps) {
  const detail = useCategoryDetail(category.id);

  return (
    <section
      aria-label={`Detalhes de ${category.name}`}
      className="flex min-w-0 flex-col gap-7 bg-paper px-5 py-7 md:px-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 flex-none"
              style={{ backgroundColor: category.color }}
            />
            <span className="type-label">
              {category.name} · {formatDate(today(), 'month')}
            </span>
          </span>
          <Money cents={category.monthTotal} className="type-figure text-[40px] md:text-[56px]" />
          {detail.isSuccess && <CategoryTrend detail={detail.data} type={category.type} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onEdit(category)}>Editar</Button>
          <Link href={statementHref(category.id, today())} className={LINK_BUTTON_CLASSES}>
            Ver transações
          </Link>
          <Button onClick={() => onDelete(category)}>Excluir</Button>
        </div>
      </div>

      {detail.isPending && (
        <p role="status" className="type-body text-muted">
          Carregando detalhes…
        </p>
      )}

      {detail.isError && (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">Não foi possível carregar os detalhes da categoria.</p>
          <Button onClick={() => void detail.refetch()}>Tentar de novo</Button>
        </div>
      )}

      {detail.isSuccess && (
        // A key remonta os blocos a cada categoria, para as barras animarem de novo
        <Fragment key={category.id}>
          <CategoryYearChart detail={detail.data} color={category.color} />
          <div className="flex flex-wrap gap-8">
            <SubcategoryBreakdown detail={detail.data} category={category} />
            <TopPlaces detail={detail.data} type={category.type} />
          </div>
        </Fragment>
      )}
    </section>
  );
}
