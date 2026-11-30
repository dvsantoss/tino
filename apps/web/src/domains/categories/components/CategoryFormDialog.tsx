'use client';

import {
  CATEGORY_COLORS,
  CATEGORY_MESSAGES,
  CATEGORY_TYPES,
  type CategoryType,
} from '@repo/shared';
import { isAxiosError } from 'axios';
import { useId, useState, type FormEvent } from 'react';

import { ColorPicker } from '@/domains/categories/components/ColorPicker';
import {
  useCreateCategory,
  useUpdateCategory,
} from '@/domains/categories/hooks/useCategoryMutations';
import {
  categoryFormSchema,
  subcategoryFormSchema,
  toCategoryFormErrors,
  type CategoryFormErrors,
  type CategoryFormValues,
} from '@/domains/categories/schemas/category-form.schema';
import type { Category } from '@/domains/categories/services/categories';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { Input } from '@/shared/components/Input';
import { Select } from '@/shared/components/Select';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

export const CATEGORY_TYPE_NAMES: Record<CategoryType, string> = {
  EXPENSE: 'Despesa',
  INCOME: 'Receita',
};

export type CategoryFormTarget =
  | { mode: 'create'; type: CategoryType }
  | { mode: 'create-subcategory'; parent: Category }
  | { mode: 'edit'; category: Category };

type CategoryFormDialogProps = {
  open: boolean;
  target: CategoryFormTarget;
  // Muda a cada abertura, para o formulário começar do zero
  formKey: number;
  onClose: () => void;
  onSaved: (category: Category) => void;
};

export function CategoryFormDialog({
  open,
  target,
  formKey,
  onClose,
  onSaved,
}: CategoryFormDialogProps) {
  const titleId = useId();

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <CategoryForm
        key={formKey}
        target={target}
        titleId={titleId}
        onCancel={onClose}
        onSaved={onSaved}
      />
    </Dialog>
  );
}

// Subcategoria só tem nome: tipo e cor vêm do pai
function isSubcategoryTarget(target: CategoryFormTarget): boolean {
  return (
    target.mode === 'create-subcategory' ||
    (target.mode === 'edit' && target.category.parentId !== null)
  );
}

function defaultColor(type: CategoryType): string {
  return type === 'INCOME' ? CATEGORY_COLORS.income : CATEGORY_COLORS.housing;
}

function initialValues(target: CategoryFormTarget): CategoryFormValues {
  if (target.mode === 'edit') {
    const { name, type, color } = target.category;
    return { name, type, color: color as CategoryFormValues['color'] };
  }
  if (target.mode === 'create-subcategory') {
    const { type, color } = target.parent;
    return { name: '', type, color: color as CategoryFormValues['color'] };
  }
  return {
    name: '',
    type: target.type,
    color: defaultColor(target.type) as CategoryFormValues['color'],
  };
}

function titleOf(target: CategoryFormTarget): string {
  const subcategory = isSubcategoryTarget(target);
  if (target.mode === 'edit') return subcategory ? 'Editar subcategoria' : 'Editar categoria';
  return subcategory ? 'Nova subcategoria' : 'Nova categoria';
}

function isConflict(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409;
}

type CategoryFormProps = {
  target: CategoryFormTarget;
  titleId: string;
  onCancel: () => void;
  onSaved: (category: Category) => void;
};

function CategoryForm({ target, titleId, onCancel, onSaved }: CategoryFormProps) {
  const subcategory = isSubcategoryTarget(target);
  const [values, setValues] = useState(() => initialValues(target));
  const [errors, setErrors] = useState<CategoryFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const pending = createMutation.isPending || updateMutation.isPending;

  function change<Field extends keyof CategoryFormValues>(
    field: Field,
    value: CategoryFormValues[Field],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    if (target.mode === 'edit') {
      const payload = subcategory
        ? { name: values.name.trim() }
        : { name: values.name.trim(), color: values.color };
      return updateMutation.mutateAsync({ id: target.category.id, payload });
    }
    if (target.mode === 'create-subcategory') {
      return createMutation.mutateAsync({ name: values.name.trim(), parentId: target.parent.id });
    }
    return createMutation.mutateAsync({
      name: values.name.trim(),
      type: values.type,
      color: values.color,
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const parsed = subcategory
      ? subcategoryFormSchema.safeParse(values)
      : categoryFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toCategoryFormErrors(parsed.error));
      return;
    }
    setErrors({});

    try {
      onSaved(await save());
    } catch (error) {
      // O único 409 do salvar é nome repetido
      if (isConflict(error)) setErrors({ name: CATEGORY_MESSAGES.nameTaken });
      else setSubmitError(SAVE_ERROR);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="flex h-full flex-col"
    >
      <DialogHeader
        title={titleOf(target)}
        titleId={titleId}
        onCancel={onCancel}
        mobileAction={
          <button
            type="submit"
            disabled={pending}
            className="focus-ring flex h-11 items-center px-3 font-medium disabled:text-muted"
          >
            Salvar
          </button>
        }
      />

      <div className="flex flex-1 flex-col gap-4.5 overflow-y-auto px-5 py-5 md:px-6">
        {target.mode === 'create-subcategory' && (
          <p className="type-body text-prose">Dentro de {target.parent.name}</p>
        )}
        <Input
          label="Nome"
          name="name"
          autoFocus
          autoComplete="off"
          value={values.name}
          error={errors.name}
          onChange={(event) => change('name', event.target.value)}
        />
        {target.mode === 'create' && (
          <Select
            label="Tipo"
            name="type"
            value={values.type}
            error={errors.type}
            onChange={(event) => change('type', event.target.value as CategoryType)}
          >
            {CATEGORY_TYPES.map((type) => (
              <option key={type} value={type}>
                {CATEGORY_TYPE_NAMES[type]}
              </option>
            ))}
          </Select>
        )}
        {!subcategory && (
          <ColorPicker
            value={values.color}
            error={errors.color}
            onChange={(color) => change('color', color as CategoryFormValues['color'])}
          />
        )}
        {submitError && (
          <p role="alert" className="type-note text-alert">
            {submitError}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4 max-md:hidden">
        <Button size="lg" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="lg" disabled={pending}>
          Salvar
        </Button>
      </div>
    </form>
  );
}
