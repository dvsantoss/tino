'use client';

import { normalizeTagName, TAG_MESSAGES } from '@repo/shared';
import { isAxiosError } from 'axios';
import { useId, useState, type FormEvent } from 'react';

import { useRenameTag } from '@/domains/tags/hooks/useTagMutations';
import type { Tag } from '@/domains/tags/services/tags';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { Input } from '@/shared/components/Input';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

type TagRenameDialogProps = {
  open: boolean;
  tag: Tag;
  // Muda a cada abertura, para o formulário começar do zero
  formKey: number;
  onClose: () => void;
};

export function TagRenameDialog({ open, tag, formKey, onClose }: TagRenameDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <RenameForm key={formKey} tag={tag} titleId={titleId} onClose={onClose} />
    </Dialog>
  );
}

// O 409 (nome de outra tag) e o 400 trazem a mensagem do campo
function apiMessage(error: unknown): string {
  if (!isAxiosError<{ message?: string }>(error)) return SAVE_ERROR;
  const status = error.response?.status;
  const message = error.response?.data?.message;
  return status && status < 500 && message ? message : SAVE_ERROR;
}

function RenameForm({ tag, titleId, onClose }: { tag: Tag; titleId: string; onClose: () => void }) {
  const [name, setName] = useState(tag.name);
  const [error, setError] = useState('');
  const rename = useRenameTag();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeTagName(name);
    if (normalized === null) {
      setError(TAG_MESSAGES.nameInvalid);
      return;
    }
    try {
      await rename.mutateAsync({ id: tag.id, name: normalized });
      onClose();
    } catch (failure) {
      setError(apiMessage(failure));
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="flex h-full flex-col"
    >
      <DialogHeader
        title="Renomear tag"
        titleId={titleId}
        onCancel={onClose}
        mobileAction={
          <button
            type="submit"
            disabled={rename.isPending}
            className="focus-ring flex h-11 items-center px-3 font-medium"
          >
            Salvar
          </button>
        }
      />
      <div className="flex flex-1 flex-col gap-3 px-5 py-5 md:px-6">
        <Input
          label="Nome"
          name="name"
          autoComplete="off"
          value={name}
          error={error}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-4 max-md:hidden md:px-6">
        <Button size="lg" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="lg" disabled={rename.isPending}>
          Salvar
        </Button>
      </div>
    </form>
  );
}
