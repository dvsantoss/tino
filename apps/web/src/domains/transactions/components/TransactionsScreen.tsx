'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { useAccounts } from '@/domains/accounts/hooks/useAccounts';
import { useCategories } from '@/domains/categories/hooks/useCategories';
import { ImportBatchChip } from '@/domains/imports/components/ImportBatchChip';
import { ImportButton } from '@/domains/imports/components/ImportButton';
import { ImportDialog } from '@/domains/imports/components/ImportDialog';
import { UndoImportDialog } from '@/domains/imports/components/UndoImportDialog';
import { useImportBatch } from '@/domains/imports/hooks/useImportBatch';
import type { ImportBatch } from '@/domains/imports/services/imports';
import { useTags } from '@/domains/tags/hooks/useTags';
import { FiltersButton } from '@/domains/transactions/components/FiltersButton';
import { FiltersDialog } from '@/domains/transactions/components/FiltersDialog';
import type { FilterSection } from '@/domains/transactions/components/filters/sections';
import { NewTransactionButton } from '@/domains/transactions/components/NewTransactionButton';
import { StatementToolbar } from '@/domains/transactions/components/StatementToolbar';
import {
  TransactionDetail,
  type TransactionDetailHandle,
} from '@/domains/transactions/components/TransactionDetail';
import { TransactionDetailDialog } from '@/domains/transactions/components/TransactionDetailDialog';
import { TransactionDetailPanel } from '@/domains/transactions/components/TransactionDetailPanel';
import { TransactionList } from '@/domains/transactions/components/TransactionList';
import { TransactionsEmptyState } from '@/domains/transactions/components/TransactionsEmptyState';
import { TransactionsSummary } from '@/domains/transactions/components/TransactionsSummary';
import { TransactionTable } from '@/domains/transactions/components/TransactionTable';
import { useStatementFilters } from '@/domains/transactions/hooks/useStatementFilters';
import { useTransactionList } from '@/domains/transactions/hooks/useTransactionList';
import { useTransactionsSummary } from '@/domains/transactions/hooks/useTransactionsSummary';
import type { TransactionsSummary as Summary } from '@/domains/transactions/services/transactions';
import { groupStatementDays } from '@/domains/transactions/utils/statement-days';
import {
  hasNarrowingFilters,
  isFullMonth,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';
import { Button } from '@/shared/components/Button';
import { Topbar } from '@/shared/components/layout/Topbar';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { isNotFoundError } from '@/shared/lib/not-found';

const DESKTOP_QUERY = '(min-width: 768px)';

export function TransactionsScreen() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY, true);
  const {
    filters,
    currentMonth,
    apply,
    replace,
    clear,
    setSearch,
    detailId,
    openDetail,
    closeDetail,
  } = useStatementFilters();
  const detailRef = useRef<TransactionDetailHandle>(null);
  const detailTitleId = useId();
  const [openSection, setOpenSection] = useState<FilterSection | null>(null);
  // Opções do modal e nomes dos chips; o extrato não espera por elas
  const accounts = useAccounts();
  const categories = useCategories();
  const tags = useTags();
  const list = useTransactionList(filters);
  const summary = useTransactionsSummary(filters);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [undoTarget, setUndoTarget] = useState<ImportBatch | null>(null);
  const batch = useImportBatch(filters.importBatchId);
  // O período só estava na URL por causa do lote: sem ele, volta o mês atual
  const withoutBatch = { ...filters, importBatchId: null, period: currentMonth };

  // Lote desfeito, de outro usuário ou inexistente: o parâmetro sai calado, como o do detalhe
  const batchNotFound = isNotFoundError(batch.error);
  useEffect(() => {
    if (batchNotFound) replace({ ...filters, importBatchId: null, period: currentMonth });
  }, [batchNotFound, filters, currentMonth, replace]);

  // Falha só no "Carregar mais" não derruba a tela: as páginas carregadas continuam
  const isError = (list.isError && !list.isFetchNextPageError) || summary.isError;
  const isPending = !isError && (list.isPending || summary.isPending);
  // Resultado anterior na tela enquanto o novo filtro carrega
  const isRefreshing = list.isPlaceholderData || summary.isPlaceholderData;

  // Com alteração pendente no detalhe aberto, ele pergunta antes de sair
  function leaveDetail(then: () => void) {
    if (detailRef.current) detailRef.current.requestLeave(then);
    else then();
  }

  function requestOpen(id: string) {
    if (id !== detailId) leaveDetail(() => openDetail(id));
  }

  // No desktop o foco volta à linha que abriu; no celular, o <dialog> já devolve
  function close() {
    const id = detailId;
    closeDetail();
    if (isDesktop && id) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(`[data-transaction-id="${id}"]`)?.focus(),
      );
    }
  }

  const detail = detailId && (
    <TransactionDetail
      ref={detailRef}
      id={detailId}
      accounts={accounts.data}
      categories={categories.data}
      knownTags={tags.data ?? []}
      isDesktop={isDesktop}
      titleId={detailTitleId}
      onClose={close}
      onDeleted={close}
      onNotFound={closeDetail}
    />
  );

  return (
    <div className="md:flex">
      <div className="min-w-0 flex-1">
        <Topbar
          title="Transações"
          actions={
            <>
              <FiltersButton onClick={() => setOpenSection('period')} />
              <ImportButton onClick={() => setIsImportOpen(true)} />
              <NewTransactionButton />
            </>
          }
        />

        <StatementToolbar
          filters={filters}
          currentMonth={currentMonth}
          accounts={accounts.data ?? []}
          categories={categories.data ?? []}
          tags={tags.data ?? []}
          isDesktop={isDesktop}
          onOpen={setOpenSection}
          onApply={apply}
          onClear={clear}
          onSearch={setSearch}
          importChip={
            filters.importBatchId && (
              <ImportBatchChip
                batch={batch.data}
                isDesktop={isDesktop}
                onRemove={() => apply(withoutBatch)}
                onUndo={() => batch.data && setUndoTarget(batch.data)}
              />
            )
          }
        />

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
            filters={filters}
            isRefreshing={isRefreshing}
            onClearFilters={clear}
            isDesktop={isDesktop}
            summary={summary.data}
            items={list.data.pages.flatMap((page) => page.items)}
            hasNextPage={list.hasNextPage}
            isFetchingNextPage={list.isFetchingNextPage}
            isFetchNextPageError={list.isFetchNextPageError}
            onLoadMore={() => void list.fetchNextPage()}
            openId={detailId}
            onOpen={requestOpen}
            // Ninguém tem transação em nenhuma conta, nem nas arquivadas
            isFirstUse={
              accounts.data !== undefined &&
              accounts.data.every((account) => account.lastTransactionDate === null)
            }
            onImport={() => setIsImportOpen(true)}
          />
        )}

        <FiltersDialog
          section={openSection}
          filters={filters}
          currentMonth={currentMonth}
          accounts={accounts.data ?? []}
          categories={categories.data ?? []}
          tags={tags.data ?? []}
          onApply={(next) => {
            apply(next);
            setOpenSection(null);
          }}
          onClose={() => setOpenSection(null)}
        />

        <ImportDialog
          open={isImportOpen}
          onClose={() => setIsImportOpen(false)}
          accounts={accounts.data ?? []}
          categories={categories.data}
          knownTags={tags.data ?? []}
          isDesktop={isDesktop}
        />

        <UndoImportDialog
          batch={undoTarget}
          onClose={() => setUndoTarget(null)}
          onUndone={() => replace(withoutBatch)}
        />
      </div>

      {isDesktop && detailId && (
        <TransactionDetailPanel transactionId={detailId} onRequestClose={() => leaveDetail(close)}>
          {detail}
        </TransactionDetailPanel>
      )}

      {!isDesktop && (
        <TransactionDetailDialog
          open={detailId !== null}
          titleId={detailTitleId}
          onRequestClose={() => leaveDetail(close)}
          onClosed={() => {
            if (detailId) closeDetail();
          }}
        >
          {detail}
        </TransactionDetailDialog>
      )}
    </div>
  );
}

type StatementContentProps = {
  filters: StatementFilters;
  isRefreshing: boolean;
  onClearFilters: () => void;
  isDesktop: boolean;
  summary: Summary;
  items: Parameters<typeof groupStatementDays>[0];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  onLoadMore: () => void;
  openId: string | null;
  onOpen: (id: string) => void;
  isFirstUse: boolean;
  onImport: () => void;
};

function StatementContent({
  filters,
  isRefreshing,
  onClearFilters,
  isDesktop,
  summary,
  items,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
  openId,
  onOpen,
  isFirstUse,
  onImport,
}: StatementContentProps) {
  if (items.length === 0) {
    // Sem nenhuma transação, o caminho é importar; com histórico, o mês vazio ou "nada encontrado"
    if (isFirstUse && !hasNarrowingFilters(filters)) {
      return <TransactionsEmptyState period={filters.period} onImport={onImport} />;
    }
    // Só o mês inteiro sem outros filtros é "o mês vazio"; o resto é "nada encontrado"
    const isPlainMonth = isFullMonth(filters.period) && !hasNarrowingFilters(filters);
    return (
      <TransactionsEmptyState
        period={filters.period}
        onClearFilters={isPlainMonth ? undefined : onClearFilters}
      />
    );
  }

  const days = groupStatementDays(items, summary.days);

  return (
    <div aria-busy={isRefreshing || undefined}>
      <TransactionsSummary summary={summary} isDesktop={isDesktop} />
      {isDesktop ? (
        <TransactionTable days={days} openId={openId} onOpen={onOpen} />
      ) : (
        <TransactionList days={days} openId={openId} onOpen={onOpen} />
      )}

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
    </div>
  );
}
