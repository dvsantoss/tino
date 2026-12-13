'use client';

import { formatDate, monthKeyToDate, monthPeriod, type IsoDate, type MonthKey } from '@repo/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import Link from 'next/link';

import type { DashboardRecent } from '@/domains/dashboard/services/dashboard';
import { recentDayLabel } from '@/domains/dashboard/utils/recent-labels';
import {
  monthStatementHref,
  transactionDetailHref,
} from '@/domains/dashboard/utils/statement-links';
import type { TransactionListItem } from '@/domains/transactions/services/transactions';
import {
  accountDisplay,
  AMOUNT_TONE_CLASSES,
  amountDisplay,
  categoryDisplay,
} from '@/domains/transactions/utils/transaction-display';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';

type RecentTransactionsProps = {
  query: UseQueryResult<DashboardRecent>;
  month: MonthKey;
  // Contas que a visão geral resolveu; vazio = todas
  accountIds: string[];
  currentMonth: MonthKey;
  isDesktop: boolean;
};

// As últimas do mês até hoje; cada linha abre o detalhe no extrato
export function RecentTransactions({
  query,
  month,
  accountIds,
  currentMonth,
  isDesktop,
}: RecentTransactionsProps) {
  const scope = { month, accountIds };
  const statementMonth = monthPeriod(monthKeyToDate(currentMonth));

  return (
    <section
      aria-labelledby="recent-transactions-title"
      className={cn(
        'flex min-w-0 flex-col bg-paper',
        isDesktop ? 'flex-[2_1_620px] gap-2 px-8 py-6' : 'gap-1.5 px-5 pt-6 pb-7',
      )}
    >
      <div
        className={cn('flex items-baseline justify-between gap-3', isDesktop ? 'mb-1.5' : 'mb-1')}
      >
        <h2 id="recent-transactions-title" className="type-section-title">
          Últimas transações
        </h2>
        <Link
          href={monthStatementHref(scope, statementMonth)}
          className="focus-ring text-[13px] text-muted hover:underline"
        >
          {isDesktop ? 'Ver extrato →' : 'Ver todas →'}
        </Link>
      </div>

      {query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">Não foi possível carregar as últimas transações.</p>
          <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
        </div>
      ) : query.data ? (
        query.data.items.length === 0 ? (
          <p className="text-[13px] text-muted">{emptyMessage(query.data.month)}</p>
        ) : (
          <ul className="flex flex-col">
            {query.data.items.map((item) => (
              <li key={item.id}>
                <RecentRow
                  item={item}
                  today={query.data.today}
                  href={transactionDetailHref({ ...scope, transactionId: item.id }, statementMonth)}
                  isDesktop={isDesktop}
                />
              </li>
            ))}
          </ul>
        )
      ) : (
        <p role="status" className="type-body text-muted">
          Carregando últimas transações…
        </p>
      )}
    </section>
  );
}

function RecentRow({
  item,
  today,
  href,
  isDesktop,
}: {
  item: TransactionListItem;
  today: IsoDate;
  href: string;
  isDesktop: boolean;
}) {
  const category = categoryDisplay(item);
  // Na transferência, "De → Para" no lugar da categoria, como no extrato
  const detail = item.type === 'TRANSFER' ? accountDisplay(item) : category.label;
  const amount = amountDisplay(item);
  const day = isDesktop ? formatDate(item.date, 'shortDayMonth') : recentDayLabel(item.date, today);
  const swatch = (
    <span
      aria-hidden="true"
      className="size-2 flex-none"
      style={{ backgroundColor: category.color }}
    />
  );
  const value = (
    <span className={cn('type-data text-right', AMOUNT_TONE_CLASSES[amount.tone])}>
      {amount.text}
    </span>
  );

  return (
    <Link
      href={href}
      aria-label={`${day}, ${item.description}, ${detail}, ${amount.text}`}
      className={cn(
        'group focus-ring border-b border-surface-active py-2.5',
        isDesktop
          ? 'grid grid-cols-[64px_minmax(0,1fr)_150px_120px] items-center gap-3'
          : 'flex items-center gap-3',
      )}
    >
      {isDesktop ? (
        <>
          <span className="type-data text-muted">{day}</span>
          <span className="truncate group-hover:underline">{item.description}</span>
          <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted">
            {swatch}
            <span className="truncate">{detail}</span>
          </span>
          {value}
        </>
      ) : (
        <>
          {swatch}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate group-hover:underline">{item.description}</span>
            <span className="truncate font-mono text-xs text-muted">
              {day} · {detail}
            </span>
          </span>
          {value}
        </>
      )}
    </Link>
  );
}

function emptyMessage(month: MonthKey): string {
  return `Nenhuma transação em ${formatDate(monthKeyToDate(month), 'month')} até hoje.`;
}
