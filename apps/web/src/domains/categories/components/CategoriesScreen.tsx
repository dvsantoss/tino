'use client';

import { CATEGORY_TYPES, type CategoryType } from '@repo/shared';
import { useState, type ReactNode } from 'react';

import {
  CategoryFormDialog,
  type CategoryFormTarget,
} from '@/domains/categories/components/CategoryFormDialog';
import { CategoryDeleteDialog } from '@/domains/categories/components/CategoryDeleteDialog';
import { CategoryDetail } from '@/domains/categories/components/CategoryDetail';
import { CategoryList } from '@/domains/categories/components/CategoryList';
import { useCategories } from '@/domains/categories/hooks/useCategories';
import type { Category } from '@/domains/categories/services/categories';
import { TagDeleteDialog } from '@/domains/tags/components/TagDeleteDialog';
import { TagList } from '@/domains/tags/components/TagList';
import { TagRenameDialog } from '@/domains/tags/components/TagRenameDialog';
import { useTags } from '@/domains/tags/hooks/useTags';
import type { Tag } from '@/domains/tags/services/tags';
import {
  buildCategoryTree,
  countByType,
  expandedCategoryId,
  resolveSelectedId,
} from '@/domains/categories/utils/category-tree';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { Topbar } from '@/shared/components/layout/Topbar';
import { cn } from '@/shared/utils/cn';

type FormState = { open: boolean; target: CategoryFormTarget; key: number };
type DeleteState = { open: boolean; category: Category | null; key: number };
type TagAction = { open: boolean; mode: 'rename' | 'delete'; tag: Tag | null; key: number };

export function CategoriesScreen() {
  const categories = useCategories();
  const tags = useTags();
  const [type, setType] = useState<CategoryType>(CATEGORY_TYPES[0]);
  const [showTags, setShowTags] = useState(false);
  const [tagAction, setTagAction] = useState<TagAction>({
    open: false,
    mode: 'rename',
    tag: null,
    key: 0,
  });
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
    setShowTags(false);
    setType(category.type);
    setSelectedId(category.id);
    setForm((current) => ({ ...current, open: false }));
  }

  function openDeletion(category: Category) {
    setDeletion((current) => ({ open: true, category, key: current.key + 1 }));
  }

  function openTagAction(mode: TagAction['mode'], tag: Tag) {
    setTagAction((current) => ({ open: true, mode, tag, key: current.key + 1 }));
  }

  const closeTagAction = () => setTagAction((current) => ({ ...current, open: false }));

  const tagsPanel = tags.isPending ? (
    <p role="status" className="type-body px-5 py-10 text-muted md:px-8">
      Carregando tags…
    </p>
  ) : tags.isError ? (
    <div role="alert" className="flex flex-col items-start gap-3 px-5 py-10 md:px-8">
      <p className="type-body">Não foi possível carregar as tags.</p>
      <Button onClick={() => void tags.refetch()}>Tentar de novo</Button>
    </div>
  ) : (
    <TagList
      tags={tags.data}
      onRename={(tag) => openTagAction('rename', tag)}
      onDelete={(tag) => openTagAction('delete', tag)}
    />
  );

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
          onTypeChange={(next) => {
            setShowTags(false);
            setType(next);
          }}
          onSelect={setSelectedId}
          tagCount={tags.data?.length}
          showTags={showTags}
          onShowTags={() => setShowTags(true)}
          tagsPanel={tagsPanel}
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

      {tagAction.tag && tagAction.mode === 'rename' && (
        <TagRenameDialog
          open={tagAction.open}
          tag={tagAction.tag}
          formKey={tagAction.key}
          onClose={closeTagAction}
        />
      )}
      {tagAction.tag && tagAction.mode === 'delete' && (
        <TagDeleteDialog
          open={tagAction.open}
          tag={tagAction.tag}
          formKey={tagAction.key}
          onClose={closeTagAction}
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
  tagCount: number | undefined;
  showTags: boolean;
  onShowTags: () => void;
  tagsPanel: ReactNode;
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
  tagCount,
  showTags,
  onShowTags,
  tagsPanel,
}: CategoriesContentProps) {
  const tree = buildCategoryTree(categories, type);
  const activeId = resolveSelectedId(tree, selectedId);
  const selected = categories.find((category) => category.id === activeId);

  return (
    <div
      className={cn(
        'border-b border-line',
        // Na aba das tags não há detalhe: a lista ocupa a largura toda
        !showTags && 'grid gap-px bg-line lg:grid-cols-[minmax(400px,1fr)_minmax(0,2fr)]',
      )}
    >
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
        tagCount={tagCount}
        showTags={showTags}
        onShowTags={onShowTags}
        tagsPanel={tagsPanel}
      />
      {!showTags && selected && (
        <CategoryDetail category={selected} onEdit={onEdit} onDelete={onDelete} />
      )}
    </div>
  );
}
