'use client';

import { isAxiosError } from 'axios';
import { useId } from 'react';

import { useUndoImport } from '@/domains/imports/hooks/useImportMutations';
import type { ImportBatch } from '@/domains/imports/services/imports';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';

type UndoImportDialogProps = {
  batch: ImportBatch | null;
  onClose: () => void;
  // Desfeita: o extrato deixa de filtrar por um lote que não existe mais
  onUndone: () => void;
};

// Confirmação no próprio modal, nunca o confirm() do navegador; o resultado aparece no mesmo lugar
export function UndoImportDialog({ batch, onClose, onUndone }: UndoImportDialogProps) {
  const titleId = useId();
  const undo = useUndoImport();
  const count = batch?.remainingCount ?? 0;
  const message =
    undo.isError &&
    ((isAxiosError<{ message?: string }>(undo.error) && undo.error.response?.data?.message) ||
      'Não foi possível desfazer. Tente de novo.');

  return (
    <Dialog
      open={batch !== null}
      onClose={() => {
        undo.reset();
        onClose();
      }}
      labelledBy={titleId}
    >
      <DialogHeader title="Desfazer importação" titleId={titleId} onCancel={onClose} />
      <div className="flex flex-col gap-3 px-5 py-6 md:px-6">
        {undo.isSuccess ? (
          <div role="status" className="flex flex-col gap-3">
            <span className="type-section-title text-[24px]">Importação desfeita</span>
            <span className="text-prose">
              {undo.data.removedCount === 1
                ? 'A transação foi removida'
                : `As ${undo.data.removedCount} transações foram removidas`}{' '}
              e o saldo inicial da {batch?.account.name} voltou ao valor anterior.
            </span>
          </div>
        ) : (
          <>
            <p className="type-body">
              {count === 1
                ? 'Desfazer a importação de 1 transação?'
                : `Desfazer a importação de ${count} transações?`}
            </p>
            <p className="text-prose">
              As transações de {batch?.fileName} que ainda existem serão excluídas, mesmo as
              editadas, e o saldo inicial da {batch?.account.name} volta ao valor de antes da
              importação. Não dá para desfazer.
            </p>
            {message && (
              <p role="alert" className="type-body text-alert">
                {message}
              </p>
            )}
          </>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface px-5 py-4 md:px-6">
        {undo.isSuccess ? (
          <Button variant="primary" size="lg" onClick={onClose}>
            Fechar
          </Button>
        ) : (
          <>
            <Button size="lg" disabled={undo.isPending} onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={undo.isPending || !batch}
              onClick={() => batch && undo.mutate(batch.id, { onSuccess: () => onUndone() })}
            >
              {undo.isPending ? 'Desfazendo…' : 'Desfazer importação'}
            </Button>
          </>
        )}
      </div>
    </Dialog>
  );
}
