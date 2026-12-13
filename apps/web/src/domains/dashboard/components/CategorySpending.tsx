'use client';

import { formatBRL, formatDate, monthKeyToDate, monthPeriod, type MonthKey } from '@repo/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import Link from 'next/link';
import { useRef, useState, type Ref } from 'react';

import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';
import {
  buildCategoryBreakdown,
  MOBILE_VISIBLE_CATEGORIES,
  splitVisible,
  type CategoryBreakdown,
  type CategorySlice,
} from '@/domains/dashboard/utils/category-breakdown';
import { formatCategoryShare, type SharePrecision } from '@/domains/dashboard/utils/category-share';
import {
  categoryStatementHref,
  expensesStatementHref,
} from '@/domains/dashboard/utils/statement-links';
import { Button } from '@/shared/components/Button';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

type CategorySpendingProps = {
  query: UseQueryResult<DashboardTrends>;
  month: MonthKey;
  // Contas que a visão geral resolveu; vazio = todas
  accountIds: string[];
  currentMonth: MonthKey;
  isDesktop: boolean;
};

const TITLE = 'Gastos por categoria';

// Lê as despesas por categoria da mesma consulta do gráfico; carregando e erro ficam no espaço do widget
export function CategorySpending({
  query,
  month,
  accountIds,
  currentMonth,
  isDesktop,
}: CategorySpendingProps) {
  const scope = { month, accountIds };
  const statementMonth = monthPeriod(monthKeyToDate(currentMonth));
  const breakdown = query.data ? buildCategoryBreakdown(query.data, month) : null;

  return (
    <section
      aria-labelledby="category-spending-title"
      className={cn(
        'flex min-w-0 flex-col bg-paper',
        isDesktop ? 'flex-[1_1_340px] gap-4.5 px-8 py-6' : 'gap-3.5 border-b border-line px-5 py-6',
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="category-spending-title" className="type-section-title">
          {TITLE}
        </h2>
        {isDesktop ? (
          <Link
            href={expensesStatementHref(scope, statementMonth)}
            className="focus-ring text-[13px] text-muted hover:underline"
          >
            Ver tudo →
          </Link>
        ) : (
          breakdown && <Money cents={breakdown.total} className="type-figure text-[18px]" />
        )}
      </div>

      {query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">Não foi possível carregar os gastos por categoria.</p>
          <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
        </div>
      ) : breakdown ? (
        <CategorySpendingContent
          breakdown={breakdown}
          isDesktop={isDesktop}
          hrefFor={(categoryId) => categoryStatementHref({ ...scope, categoryId }, statementMonth)}
        />
      ) : (
        <p role="status" className="type-body text-muted">
          Carregando gastos por categoria…
        </p>
      )}
    </section>
  );
}

function CategorySpendingContent({
  breakdown,
  isDesktop,
  hrefFor,
}: {
  breakdown: CategoryBreakdown;
  isDesktop: boolean;
  hrefFor: (categoryId: string) => string;
}) {
  const { total, slices } = breakdown;
  const count = slices.length;

  return (
    <>
      {isDesktop && (
        <div className="flex flex-col gap-1">
          <Money cents={total} className="type-figure text-[28px]" />
          <span className="text-[13px] text-muted">
            {count === 0
              ? emptyMessage(breakdown.month)
              : `em ${count} ${count === 1 ? 'categoria' : 'categorias'}`}
          </span>
        </div>
      )}
      {!isDesktop && count === 0 && (
        <p className="text-[13px] text-muted">{emptyMessage(breakdown.month)}</p>
      )}
      {count > 0 && (
        <>
          <div
            role="img"
            aria-label="Distribuição dos gastos por categoria"
            className={cn('flex gap-0.5', isDesktop ? 'h-3.5' : 'h-3')}
          >
            {slices.map((slice) => (
              <div
                key={slice.id}
                data-testid="category-bar-slice"
                style={{ width: `${slice.share * 100}%`, backgroundColor: slice.color }}
              />
            ))}
          </div>
          <CategoryList slices={slices} isDesktop={isDesktop} hrefFor={hrefFor} />
        </>
      )}
    </>
  );
}

function CategoryList({
  slices,
  isDesktop,
  hrefFor,
}: {
  slices: CategorySlice[];
  isDesktop: boolean;
  hrefFor: (categoryId: string) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const firstHiddenRef = useRef<HTMLAnchorElement>(null);
  const { visible, hidden } =
    isDesktop || expanded
      ? { visible: slices, hidden: [] }
      : splitVisible(slices, MOBILE_VISIBLE_CATEGORIES);
  const precision: SharePrecision = isDesktop ? 'tenths' : 'integer';

  function showAll() {
    setExpanded(true);
    // O botão some: o foco vai para a primeira categoria que apareceu
    requestAnimationFrame(() => firstHiddenRef.current?.focus());
  }

  return (
    <>
      <ul className="flex flex-col">
        {visible.map((slice, index) => (
          <li key={slice.id}>
            <CategoryRow
              slice={slice}
              href={hrefFor(slice.id)}
              precision={precision}
              isDesktop={isDesktop}
              ref={!isDesktop && index === MOBILE_VISIBLE_CATEGORIES ? firstHiddenRef : undefined}
            />
          </li>
        ))}
      </ul>
      {hidden.length > 0 && (
        <Button size="lg" className="self-start" onClick={showAll}>
          Mostrar mais {hidden.length}
        </Button>
      )}
    </>
  );
}

function CategoryRow({
  slice,
  href,
  precision,
  isDesktop,
  ref,
}: {
  slice: CategorySlice;
  href: string;
  precision: SharePrecision;
  isDesktop: boolean;
  ref?: Ref<HTMLAnchorElement>;
}) {
  const share = formatCategoryShare(slice.share, precision);

  return (
    <Link
      ref={ref}
      href={href}
      aria-label={`${slice.name}, ${share}, ${formatBRL(slice.amount)}`}
      className="group focus-ring flex items-center gap-2.5 border-b border-surface-active py-2"
    >
      <span
        aria-hidden="true"
        className="size-2 flex-none"
        style={{ backgroundColor: slice.color }}
      />
      <span className="flex-1 group-hover:underline">{slice.name}</span>
      <span className={cn('text-[13px] text-muted', isDesktop && 'type-data')}>{share}</span>
      <Money
        cents={slice.amount}
        className={cn('type-data text-right', isDesktop ? 'w-23' : 'w-22')}
      />
    </Link>
  );
}

function emptyMessage(month: MonthKey): string {
  return `Nenhuma despesa em ${formatDate(monthKeyToDate(month), 'month')}.`;
}
