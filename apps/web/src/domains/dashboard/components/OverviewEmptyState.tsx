'use client';

import Link from 'next/link';

import { Button } from '@/shared/components/Button';
import { useNewTransaction } from '@/shared/components/layout/NewTransactionContext';

type OverviewEmptyStateProps = {
  kind: 'no-accounts' | 'no-transactions';
};

export function OverviewEmptyState({ kind }: OverviewEmptyStateProps) {
  const { open } = useNewTransaction();

  if (kind === 'no-accounts') {
    return (
      <div className="flex flex-col items-start gap-3 px-5 pt-7.5 md:px-8">
        <h2 className="type-section-title">Comece criando uma conta</h2>
        <p className="type-body text-prose">
          O saldo e o resumo do mês aparecem aqui depois que você cadastra suas contas.
        </p>
        <Link href="/contas" className="focus-ring type-body underline">
          Ir para Contas
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3 border-t border-line px-5 py-7.5 md:px-8">
      <h2 className="type-section-title">Nenhuma transação ainda</h2>
      <p className="type-body text-prose">
        Lance a primeira receita ou despesa para ver o resumo do mês.
      </p>
      <Button variant="primary" onClick={open}>
        Nova transação
      </Button>
    </div>
  );
}
