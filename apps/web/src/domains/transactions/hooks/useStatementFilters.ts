'use client';

import { monthPeriod, today, type Period } from '@repo/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import {
  defaultFilters,
  parseDetailId,
  parseStatementFilters,
  serializeStatementFilters,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';

export type StatementFiltersState = {
  filters: StatementFilters;
  currentMonth: Period;
  apply: (next: StatementFilters) => void;
  // Sem passo no histórico: tirar um parâmetro que deixou de valer
  replace: (next: StatementFilters) => void;
  clear: () => void;
  setSearch: (search: string) => void;
  // Transação aberta no detalhe (?transacao=), só um uuid
  detailId: string | null;
  openDetail: (id: string) => void;
  closeDetail: () => void;
};

// A URL é a fonte da verdade: ler é parsear, mudar é navegar
export function useStatementFilters(): StatementFiltersState {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Fixo enquanto a tela está aberta: o padrão não muda à meia-noite
  const [currentMonth] = useState<Period>(() => monthPeriod(today()));
  const filters = useMemo(
    () => parseStatementFilters(params, currentMonth),
    [params, currentMonth],
  );

  const detailId = parseDetailId(params);

  // push cria um passo no histórico (voltar desfaz o filtro); replace não.
  // Trocar um filtro mantém o detalhe aberto
  function navigate(
    next: StatementFilters,
    mode: 'push' | 'replace',
    nextDetailId: string | null = detailId,
  ) {
    const query = serializeStatementFilters(next, currentMonth, nextDetailId);
    router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return {
    filters,
    currentMonth,
    apply: (next) => navigate(next, 'push'),
    replace: (next) => navigate(next, 'replace'),
    clear: () => navigate(defaultFilters(currentMonth), 'push'),
    // Cada pausa na digitação não vira um passo do voltar
    setSearch: (search) => navigate({ ...filters, search }, 'replace'),
    detailId,
    // Abrir é um passo do voltar; trocar de transação e fechar não empilham
    openDetail: (id) => navigate(filters, detailId ? 'replace' : 'push', id),
    closeDetail: () => navigate(filters, 'replace', null),
  };
}
