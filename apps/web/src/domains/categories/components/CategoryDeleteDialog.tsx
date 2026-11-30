'use client';

import { useId, useState } from 'react';

import { CATEGORY_TYPE_NAMES } from '@/domains/categories/components/CategoryFormDialog';
import { useDeleteCategory } from '@/domains/categories/hooks/useCategoryMutations';
import type { Category } from '@/domains/categories/services/categories';
import { getDeleteTargets } from '@/domains/categories/utils/delete-targets';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { Select } from '@/shared/components/Select';

const DELETE_ERROR = 'Não foi possível excluir. Tente de novo.';

type CategoryDeleteDialogProps = {
  open: boolean;
  category: Category;
  categories: Category[];
  // Muda a cada abertura, para o passo começar do zero
  formKey: number;
  onClose: () => void;
  onDeleted: () => void;
};

export function CategoryDeleteDialog({
  open,
  category,
  categories,
  formKey,
  onClose,
  onDeleted,
}: CategoryDeleteDialogProps) {
  const titleId = useId();

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <DeleteStep
        key={formKey}
        category={category}
        categories={categories}
        titleId={titleId}
        onCancel={onClose}
        onDeleted={onDeleted}
      />
    </Dialog>
  );
}

type DeleteStepProps = {
  category: Category;
  categories: Category[];
  titleId: string;
  onCancel: () => void;
  onDeleted: () => void;
};

function formatTransactionCount(count: number): string {
  return count === 1 ? '1 transação será movida' : `${count} transações serão movidas`;
}

function DeleteStep({ category, categories, titleId, onCancel, onDeleted }: DeleteStepProps) {
  const [moveTo, setMoveTo] = useState('');
  const deleteMutation = useDeleteCategory();

  const subcategory = category.parentId !== null;
  const hasSubcategories = categories.some((item) => item.parentId === category.id);
  const needsDestination = category.transactionCount > 0;
  const targets = getDeleteTargets(categories, category);
  const canDelete = !deleteMutation.isPending && (!needsDestination || moveTo !== '');

  function handleDelete() {
    deleteMutation.mutate(
      { id: category.id, moveTo: needsDestination ? moveTo : undefined },
      { onSuccess: onDeleted },
    );
  }

  return (
    <div className="flex h-full flex-col">
      <DialogHeader
        title={subcategory ? 'Excluir subcategoria' : 'Excluir categoria'}
        titleId={titleId}
        onCancel={onCancel}
      />

      <div className="flex flex-1 flex-col gap-3 px-5 py-5 md:px-6">
        <p className="type-body font-medium">Excluir {category.name}?</p>
        <p className="type-body text-prose">Essa ação não pode ser desfeita.</p>
        {hasSubcategories && (
          <p className="type-body text-prose">As subcategorias também serão excluídas.</p>
        )}

        {needsDestination && targets.length > 0 && (
          <>
            <p className="type-body text-prose">
              {formatTransactionCount(category.transactionCount)} para a categoria que você
              escolher.
            </p>
            <Select
              label="Mover transações para"
              name="moveTo"
              value={moveTo}
              onChange={(event) => setMoveTo(event.target.value)}
            >
              <option value="" disabled>
                Escolha uma categoria
              </option>
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.label}
                </option>
              ))}
            </Select>
          </>
        )}

        {needsDestination && targets.length === 0 && (
          <p role="alert" className="type-note text-alert">
            Crie outra categoria de {CATEGORY_TYPE_NAMES[category.type].toLowerCase()} para mover{' '}
            {category.transactionCount === 1
              ? 'a transação'
              : `as ${category.transactionCount} transações`}{' '}
            antes de excluir esta.
          </p>
        )}

        {deleteMutation.isError && (
          <p role="alert" className="type-note text-alert">
            {DELETE_ERROR}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-4 md:px-6">
        <Button size="lg" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" size="lg" disabled={!canDelete} onClick={handleDelete}>
          Excluir
        </Button>
      </div>
    </div>
  );
}
