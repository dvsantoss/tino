'use client';

import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { useNewTransaction } from '@/shared/components/layout/NewTransactionContext';

// Só no desktop: no celular, o + da tab bar faz o mesmo
export function NewTransactionButton() {
  const { open } = useNewTransaction();

  return (
    <Button
      variant="primary"
      icon={<PlusIcon size={15} strokeWidth={1.8} />}
      aria-keyshortcuts="N"
      onClick={open}
      className="max-md:hidden"
    >
      Nova transação
    </Button>
  );
}
