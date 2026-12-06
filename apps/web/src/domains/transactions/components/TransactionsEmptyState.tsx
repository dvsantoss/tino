import { formatDate, type Period } from '@repo/shared';

import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { useNewTransaction } from '@/shared/components/layout/NewTransactionContext';

// O botão aparece também no celular: é o caminho para o primeiro lançamento
export function TransactionsEmptyState({ period }: { period: Period }) {
  const { open } = useNewTransaction();

  return (
    <div className="flex flex-col items-center gap-5 px-5 py-16 text-center md:px-8">
      <p className="type-body text-prose">
        Nenhuma transação em {formatDate(period.start, 'month')}.
      </p>
      <Button
        variant="primary"
        size="lg"
        icon={<PlusIcon size={15} strokeWidth={1.8} />}
        onClick={open}
      >
        Nova transação
      </Button>
    </div>
  );
}
