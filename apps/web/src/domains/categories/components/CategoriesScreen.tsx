'use client';

import { CATEGORY_TYPES, type CategoryType } from '@repo/shared';
import { useState } from 'react';

import {
  CategoryFormDialog,
  type CategoryFormTarget,
} from '@/domains/categories/components/CategoryFormDialog';
import { CategoryDeleteDialog } from '@/domains/categories/components/CategoryDeleteDialog';
import { CategoryDetail } from '@/domains/categories/components/CategoryDetail';
import { CategoryList } from '@/domains/categories/components/CategoryList';
import { useCategories } from '@/domains/categories/hooks/useCategories';
import type { Category } from '@/domains/categories/services/categories';
import {
  buildCategoryTree,
  countByType,
  expandedCategoryId,
  resolveSelectedId,
} from '@/domains/categories/utils/category-tree';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { Topbar } from '@/shared/components/layout/Topbar';

type FormState = { open: boolean; target: CategoryFormTarget; key: number };
type DeleteState = { open: boolean; category: Category | null; key: number };

export function CategoriesScreen() {
  const categories = useCategories();
  const [type, setType] = useState<CategoryType>(CATEGORY_TYPES[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    open: false,
    target: { mode: 'create', type: CATEGORY_TYPES[0] },
    key: 0,
  });

  const [deletion, setDeletion] = useState<DeleteState>({ open: false, category: null, key: 0 });

  // O alvo continua montado ao fechar, para o conteúdo não sumir antes do diálogo
  function openForm(target: CategoryFormTarget) {
    setForm((current) => ({ open: true, target, key: current.key + 1 }));
  }

  // A categoria salva fica selecionada, na aba do tipo dela
  function handleSaved(category: Category) {
    setType(category.type);
    setSelectedId(category.id);
    setForm((current) => ({ ...current, open: false }));
  }

  function openDeletion(category: Category) {
    setDeletion((current) => ({ open: true, category, key: current.key + 1 }));
  }

  const newCategoryButton = (
    <Button
      variant="primary"
      icon={<PlusIcon size={15} strokeWidth={1.8} />}
      onClick={() => openForm({ mode: 'create', type })}
    >
      Nova categoria
    </Button>
  );

  return (
    <>
      <Topbar title="Categorias" actions={newCategoryButton} />

      {categories.isPending && (
        <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
          Carregando categorias…
        </p>
      )}

      {categories.isError && (
        <div role="alert" className="flex flex-col items-start gap-3 px-5 pt-7.5 md:px-8">
          <p className="type-body">Não foi possível carregar as categorias.</p>
          <Button onClick={() => void categories.refetch()}>Tentar de novo</Button>
        </div>
      )}

      {categories.isSuccess && (
        <CategoriesContent
          categories={categories.data}
          type={type}
          selectedId={selectedId}
          onTypeChange={setType}
          onSelect={setSelectedId}
          onCreate={() => openForm({ mode: 'create', type })}
          onCreateSubcategory={(parent) => openForm({ mode: 'create-subcategory', parent })}
          onEdit={(category) => openForm({ mode: 'edit', category })}
          onDelete={openDeletion}
        />
      )}

      <CategoryFormDialog
        open={form.open}
        target={form.target}
        formKey={form.key}
        onClose={() => setForm((current) => ({ ...current, open: false }))}
        onSaved={handleSaved}
      />

      {deletion.category && categories.isSuccess && (
        <CategoryDeleteDialog
          open={deletion.open}
          category={deletion.category}
          categories={categories.data}
          formKey={deletion.key}
          onClose={() => setDeletion((current) => ({ ...current, open: false }))}
          onDeleted={() => setDeletion((current) => ({ ...current, open: false }))}
        />
      )}
    </>
  );
}

type CategoriesContentProps = {
  categories: Category[];
  type: CategoryType;
  selectedId: string | null;
  onTypeChange: (type: CategoryType) => void;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onCreateSubcategory: (parent: Category) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
};

function CategoriesContent({
  categories,
  type,
  selectedId,
  onTypeChange,
  onSelect,
  onCreate,
  onCreateSubcategory,
  onEdit,
  onDelete,
}: CategoriesContentProps) {
  const tree = buildCategoryTree(categories, type);
  const activeId = resolveSelectedId(tree, selectedId);
  const selected = categories.find((category) => category.id === activeId);

  return (
    <div className="grid gap-px border-b border-line bg-line lg:grid-cols-[minmax(400px,1fr)_minmax(0,2fr)]">
      <CategoryList
        type={type}
        counts={countByType(categories)}
        tree={tree}
        selectedId={activeId}
        expandedId={expandedCategoryId(categories, activeId)}
        onTypeChange={onTypeChange}
        onSelect={onSelect}
        onCreate={onCreate}
        onCreateSubcategory={onCreateSubcategory}
      />
      {selected && <CategoryDetail category={selected} onEdit={onEdit} onDelete={onDelete} />}
    </div>
  );
}
