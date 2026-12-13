'use client';

import { toMonthKey, today, type MonthKey } from '@repo/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { OverviewFilters } from '@/domains/dashboard/services/dashboard';
import {
  parseOverviewFilters,
  serializeOverviewFilters,
} from '@/domains/dashboard/utils/overview-filters';
import { parseTrendChart, type TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';

// Mês, contas e tipo de gráfico moram na URL: ler é parsear, trocar é navegar
export function useOverviewFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Fixo enquanto a tela está aberta: o padrão não muda à meia-noite
  const [currentMonth] = useState<MonthKey>(() => toMonthKey(today()));
  const filters = parseOverviewFilters(params, currentMonth);
  const chart = parseTrendChart(params);

  function urlFor(next: OverviewFilters, nextChart: TrendChartType) {
    const query = serializeOverviewFilters(next, currentMonth, nextChart);
    return query ? `${pathname}?${query}` : pathname;
  }

  // Mês e contas: o voltar desfaz
  function setFilters(patch: Partial<OverviewFilters>) {
    router.push(urlFor({ ...filters, ...patch }, chart), { scroll: false });
  }

  // Tipo de gráfico: o voltar não passa por cada clique
  function setChart(next: TrendChartType) {
    router.replace(urlFor(filters, next), { scroll: false });
  }

  return { filters, chart, currentMonth, setFilters, setChart };
}
