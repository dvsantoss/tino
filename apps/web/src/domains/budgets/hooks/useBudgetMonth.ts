'use client';

import { toMonthKey, today, type MonthKey } from '@repo/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { parseBudgetMonth, serializeBudgetMonth } from '@/domains/budgets/utils/budget-month';

// O mês da tela mora na URL: ler é parsear, trocar é navegar (o voltar desfaz)
export function useBudgetMonth() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Fixo enquanto a tela está aberta: o padrão não muda à meia-noite
  const [currentMonth] = useState<MonthKey>(() => toMonthKey(today()));
  const month = parseBudgetMonth(params, currentMonth);

  function setMonth(next: MonthKey) {
    const query = serializeBudgetMonth(next, currentMonth);
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return { month, currentMonth, setMonth };
}
