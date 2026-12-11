'use client';

import { shiftMonthKey } from '@repo/shared';
import Link from 'next/link';
import { useState } from 'react';

import { BudgetFormDialog } from '@/domains/budgets/components/BudgetFormDialog';
import { BudgetList } from '@/domains/budgets/components/BudgetList';
import { BudgetTable } from '@/domains/budgets/components/BudgetTable';
import { CopyBudgetDialog } from '@/domains/budgets/components/CopyBudgetDialog';
import { MonthStepper } from '@/domains/budgets/components/MonthStepper';
import { useBudgetMonth } from '@/domains/budgets/hooks/useBudgetMonth';
import { useBudgets } from '@/domains/budgets/hooks/useBudgets';
import { buildBudgetRows } from '@/domains/budgets/utils/budget-rows';
import { useCategories } from '@/domains/categories/hooks/useCategories';
import { Button } from '@/shared/components/Button';
import { Topbar } from '@/shared/components/layout/Topbar';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

type FormState = { open: boolean; focusCategoryId: string | null; key: number };
type CopyState = { open: boolean; key: number };

export function BudgetsScreen() {
  const { month, setMonth } = useBudgetMonth();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const categories = useCategories();
  const budgets = useBudgets(month);
  // A origem da cópia: decide se o botão fica habilitado
  const previousMonth = shiftMonthKey(month, -1);
  const previous = useBudgets(previousMonth);
  const [form, setForm] = useState<FormState>({ open: false, focusCategoryId: null, key: 0 });
  const [copy, setCopy] = useState<CopyState>({ open: false, key: 0 });

  // O placeholder ainda pode ser o mês anterior de outro mês: só vale o do mês certo
  const source = previous.data?.month === previousMonth ? previous.data : undefined;
  const canCopy = (source?.budgets.length ?? 0) > 0;
  const loaded = categories.isSuccess && budgets.isSuccess;
  const table = loaded ? buildBudgetRows(categories.data, budgets.data.budgets) : null;

  function openForm(focusCategoryId: string | null = null) {
    setForm((current) => ({ open: true, focusCategoryId, key: current.key + 1 }));
  }

  function openCopy() {
    setForm((current) => ({ ...current, open: false }));
    setCopy((current) => ({ open: true, key: current.key + 1 }));
  }

  const copyButton = (
    <Button disabled={!canCopy} onClick={openCopy}>
      Copiar do mês anterior
    </Button>
  );
  const actions = isDesktop ? (
    <>
      <MonthStepper month={month} onChange={setMonth} />
      {copyButton}
      <Button variant="primary" disabled={!table?.rows.length} onClick={() => openForm()}>
        Editar orçamento
      </Button>
    </>
  ) : (
    <Button size="lg" disabled={!table?.rows.length} onClick={() => openForm()}>
      Editar
    </Button>
  );

  return (
    <>
      <Topbar title="Orçamentos" actions={actions} />

      {!isDesktop && (
        <div className="flex items-center justify-center border-b border-line px-5 py-3">
          <MonthStepper month={month} onChange={setMonth} />
        </div>
      )}

      {(categories.isPending || budgets.isPending) && (
        <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
          Carregando orçamentos…
        </p>
      )}

      {(categories.isError || budgets.isError) && (
        <div role="alert" className="flex flex-col items-start gap-3 px-5 pt-7.5 md:px-8">
          <p className="type-body">Não foi possível carregar os orçamentos.</p>
          <Button
            onClick={() => {
              void categories.refetch();
              void budgets.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      )}

      {table && !table.rows.length && (
        <div className="flex flex-col items-start gap-3 px-5 pt-7.5 md:px-8">
          <p className="type-body">Você ainda não tem categorias de despesa para orçar.</p>
          <Link href="/categorias" className="focus-ring type-body underline">
            Criar categorias
          </Link>
        </div>
      )}

      {table &&
        table.rows.length > 0 &&
        (isDesktop ? (
          <BudgetTable {...table} onDefine={openForm} />
        ) : (
          <BudgetList {...table} onDefine={openForm} />
        ))}

      {table && (
        <BudgetFormDialog
          open={form.open}
          formKey={form.key}
          month={month}
          rows={table.rows}
          focusCategoryId={form.focusCategoryId}
          canCopy={canCopy}
          onCopy={openCopy}
          onClose={() => setForm((current) => ({ ...current, open: false }))}
        />
      )}

      {source && categories.isSuccess && (
        <CopyBudgetDialog
          open={copy.open}
          formKey={copy.key}
          month={month}
          source={source}
          categories={categories.data}
          onClose={() => setCopy((current) => ({ ...current, open: false }))}
        />
      )}
    </>
  );
}
