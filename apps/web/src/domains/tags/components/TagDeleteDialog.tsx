'use client';

import { formatTag } from '@repo/shared';
import { useId } from 'react';

import { useDeleteTag } from '@/domains/tags/hooks/useTagMutations';
import type { Tag } from '@/domains/tags/services/tags';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';

const DELETE_ERROR = 'Não foi possível excluir. Tente de novo.';

type TagDeleteDialogProps = {
  open: boolean;
  tag: Tag;
  formKey: number;
  onClose: () => void;
};

export function deleteTagMessage({ transactionCount }: Tag): string {
  if (transactionCount === 0) return 'Ela não está em nenhuma transação.';
  const count = transactionCount === 1 ? '1 transação' : `${transactionCount} transações`;
  return `Ela sai de ${count}; as transações continuam.`;
}

export function TagDeleteDialog({ open, tag, formKey, onClose }: TagDeleteDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <DeleteStep key={formKey} tag={tag} titleId={titleId} onClose={onClose} />
    </Dialog>
  );
}

function DeleteStep({ tag, titleId, onClose }: { tag: Tag; titleId: string; onClose: () => void }) {
  const remove = useDeleteTag();

  return (
    <div className="flex h-full flex-col">
      <DialogHeader title="Excluir tag" titleId={titleId} onCancel={onClose} />
      <div className="flex flex-1 flex-col gap-3 px-5 py-5 md:px-6">
        <p className="type-body font-medium">Excluir {formatTag(tag.name)}?</p>
        <p className="type-body text-prose">{deleteTagMessage(tag)}</p>
        {remove.isError && (
          <p role="alert" className="type-note text-alert">
            {DELETE_ERROR}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-4 md:px-6">
        <Button size="lg" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          variant="primary"
          size="lg"
          disabled={remove.isPending}
          onClick={() => remove.mutate(tag.id, { onSuccess: onClose })}
        >
          Excluir
        </Button>
      </div>
    </div>
  );
}
