'use client';

import { monthPeriod, today, type Period } from '@repo/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import {
  defaultFilters,
  parseStatementFilters,
  serializeStatementFilters,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';

export type StatementFiltersState = {
  filters: StatementFilters;
  currentMonth: Period;
  apply: (next: StatementFilters) => void;
  clear: () => void;
  setSearch: (search: string) => void;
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

  // push cria um passo no histórico (voltar desfaz o filtro); replace não
  function navigate(next: StatementFilters, mode: 'push' | 'replace') {
    const query = serializeStatementFilters(next, currentMonth);
    router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return {
    filters,
    currentMonth,
    apply: (next) => navigate(next, 'push'),
    clear: () => navigate(defaultFilters(currentMonth), 'push'),
    // Cada pausa na digitação não vira um passo do voltar
    setSearch: (search) => navigate({ ...filters, search }, 'replace'),
  };
}
