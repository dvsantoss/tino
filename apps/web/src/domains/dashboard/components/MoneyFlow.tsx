'use client';

import { formatDate, monthKeyToDate, monthPeriod, type MonthKey } from '@repo/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

import { SankeyDiagram } from '@/domains/dashboard/components/SankeyDiagram';
import type { DashboardFlow } from '@/domains/dashboard/services/dashboard';
import {
  buildMoneyFlow,
  FLOW_DETAIL_LABELS,
  type FlowDetail,
} from '@/domains/dashboard/utils/money-flow';
import { flowStatementHref } from '@/domains/dashboard/utils/statement-links';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';

type MoneyFlowProps = {
  query: UseQueryResult<DashboardFlow>;
  month: MonthKey;
  // Contas que a visão geral resolveu; vazio = todas
  accountIds: string[];
  currentMonth: MonthKey;
};

const DETAILS = Object.keys(FLOW_DETAIL_LABELS) as FlowDetail[];

// Só no desktop, numa linha inteira; cada parte abre o extrato do mês
// A escolha Categorias/Subcategorias vale enquanto a tela está aberta
export function MoneyFlow({ query, month, accountIds, currentMonth }: MoneyFlowProps) {
  const [detail, setDetail] = useState<FlowDetail>('categories');
  const statementMonth = monthPeriod(monthKeyToDate(currentMonth));
  const flow = query.data ? buildMoneyFlow(query.data, detail) : undefined;

  return (
    <section
      aria-labelledby="money-flow-title"
      className="flex min-w-0 basis-full flex-col gap-4.5 bg-paper px-8 py-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="money-flow-title" className="type-section-title">
          Para onde foi o dinheiro
        </h2>
        {flow && <DetailToggle value={detail} onChange={setDetail} />}
      </div>

      {query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">Não foi possível carregar para onde foi o dinheiro.</p>
          <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
        </div>
      ) : flow ? (
        <SankeyDiagram
          flow={flow}
          month={query.data!.month}
          hrefFor={(node) =>
            flowStatementHref({ month: query.data!.month, accountIds }, node, statementMonth)
          }
        />
      ) : flow === null ? (
        <p className="text-[13px] text-muted">
          Nenhuma receita ou despesa em {formatDate(monthKeyToDate(month), 'month')}.
        </p>
      ) : (
        <p role="status" className="type-body text-muted">
          Carregando para onde foi o dinheiro…
        </p>
      )}
    </section>
  );
}

function DetailToggle({
  value,
  onChange,
}: {
  value: FlowDetail;
  onChange: (value: FlowDetail) => void;
}) {
  return (
    <div role="group" aria-label="Detalhe dos destinos" className="flex items-baseline gap-3.5">
      {DETAILS.map((detail) => {
        const selected = detail === value;
        return (
          <button
            key={detail}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(detail)}
            className={cn(
              'focus-ring',
              selected ? 'border-b border-ink text-[13px] text-ink' : 'type-label',
            )}
          >
            {FLOW_DETAIL_LABELS[detail]}
          </button>
        );
      })}
    </div>
  );
}
