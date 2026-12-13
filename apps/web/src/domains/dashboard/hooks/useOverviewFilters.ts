'use client';

import { toMonthKey, today, type MonthKey } from '@repo/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { OverviewFilters } from '@/domains/dashboard/services/dashboard';
import {
  parseOverviewFilters,
  serializeOverviewFilters,
} from '@/domains/dashboard/utils/overview-filters';

// Mês e contas moram na URL: ler é parsear, trocar é navegar (o voltar desfaz)
export function useOverviewFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Fixo enquanto a tela está aberta: o padrão não muda à meia-noite
  const [currentMonth] = useState<MonthKey>(() => toMonthKey(today()));
  const filters = parseOverviewFilters(params, currentMonth);

  function setFilters(patch: Partial<OverviewFilters>) {
    const query = serializeOverviewFilters({ ...filters, ...patch }, currentMonth);
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return { filters, currentMonth, setFilters };
}
