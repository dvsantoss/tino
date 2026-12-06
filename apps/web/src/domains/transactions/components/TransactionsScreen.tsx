'use client';

import { monthPeriod, today, type Period } from '@repo/shared';
import { useState } from 'react';

import { NewTransactionButton } from '@/domains/transactions/components/NewTransactionButton';
import { PeriodChip } from '@/domains/transactions/components/PeriodChip';
import { TransactionList } from '@/domains/transactions/components/TransactionList';
import { TransactionsEmptyState } from '@/domains/transactions/components/TransactionsEmptyState';
import { TransactionsSummary } from '@/domains/transactions/components/TransactionsSummary';
import { TransactionTable } from '@/domains/transactions/components/TransactionTable';
import { useTransactionList } from '@/domains/transactions/hooks/useTransactionList';
import { useTransactionsSummary } from '@/domains/transactions/hooks/useTransactionsSummary';
import type { TransactionsSummary as Summary } from '@/domains/transactions/services/transactions';
import { groupStatementDays } from '@/domains/transactions/utils/statement-days';
import { Button } from '@/shared/components/Button';
import { Topbar } from '@/shared/components/layout/Topbar';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

const DESKTOP_QUERY = '(min-width: 768px)';

export function TransactionsScreen() {
  // Fixo enquanto a tela está aberta: a chave das consultas não muda à meia-noite
  const [period] = useState<Period>(() => monthPeriod(today()));
  const isDesktop = useMediaQuery(DESKTOP_QUERY, true);
  const list = useTransactionList(period);
  const summary = useTransactionsSummary(period);

  // Falha só no "Carregar mais" não derruba a tela: as páginas carregadas continuam
  const isError = (list.isError && !list.isFetchNextPageError) || summary.isError;
  const isPending = !isError && (list.isPending || summary.isPending);

  return (
    <>
      <Topbar title="Transações" actions={<NewTransactionButton />} />

      <div className="px-5 pt-3.5 md:border-b md:border-line md:px-8 md:py-3.5">
        <PeriodChip period={period} isDesktop={isDesktop} />
      </div>

      {isPending && (
        <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
          Carregando transações…
        </p>
      )}

      {isError && (
        <div role="alert" className="flex flex-col items-start gap-3 px-5 pt-7.5 md:px-8">
          <p className="type-body">Não foi possível carregar as transações.</p>
          <Button
            onClick={() => {
              void list.refetch();
              void summary.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      )}

      {!isPending && !isError && list.data && summary.data && (
        <StatementContent
          period={period}
          isDesktop={isDesktop}
          summary={summary.data}
          items={list.data.pages.flatMap((page) => page.items)}
          hasNextPage={list.hasNextPage}
          isFetchingNextPage={list.isFetchingNextPage}
          isFetchNextPageError={list.isFetchNextPageError}
          onLoadMore={() => void list.fetchNextPage()}
        />
      )}
    </>
  );
}

type StatementContentProps = {
  period: Period;
  isDesktop: boolean;
  summary: Summary;
  items: Parameters<typeof groupStatementDays>[0];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  onLoadMore: () => void;
};

function StatementContent({
  period,
  isDesktop,
  summary,
  items,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
}: StatementContentProps) {
  if (items.length === 0) return <TransactionsEmptyState period={period} />;

  const days = groupStatementDays(items, summary.days);

  return (
    <>
      <TransactionsSummary summary={summary} isDesktop={isDesktop} />
      {isDesktop ? <TransactionTable days={days} /> : <TransactionList days={days} />}

      {hasNextPage && (
        <div className="flex flex-wrap items-center gap-3 px-5 py-5 md:px-8">
          <Button onClick={onLoadMore} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
          </Button>
          {isFetchNextPageError && !isFetchingNextPage && (
            <p role="alert" className="type-body text-alert">
              Não foi possível carregar mais transações.
            </p>
          )}
        </div>
      )}
    </>
  );
}
