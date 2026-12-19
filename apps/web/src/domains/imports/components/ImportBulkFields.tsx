import type { EntryType } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';
import { CategoryOptions } from '@/domains/imports/components/CategoryOptions';
import type { BulkCategories } from '@/domains/imports/utils/import-review';
import { TagInput } from '@/domains/tags/components/TagInput';
import type { Tag } from '@/domains/tags/services/tags';
import { Select } from '@/shared/components/Select';

type ImportBulkFieldsProps = {
  tags: string[];
  knownTags: Tag[];
  bulk: BulkCategories;
  categories: Category[];
  onTagsChange: (tags: string[]) => void;
  onBulkChange: (type: EntryType, categoryId: string | null) => void;
};

const BULK_LABELS: Record<EntryType, string> = {
  EXPENSE: 'Despesas sem categoria',
  INCOME: 'Receitas sem categoria',
};

// Valem para o lote inteiro: as tags em todas as transações e a categoria das linhas com aviso
export function ImportBulkFields({
  tags,
  knownTags,
  bulk,
  categories,
  onTagsChange,
  onBulkChange,
}: ImportBulkFieldsProps) {
  return (
    <div className="grid gap-3.5 border-b border-line px-5 py-3.5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] md:px-7">
      <TagInput
        label="Tags em todas as linhas"
        value={tags}
        onChange={onTagsChange}
        tags={knownTags}
      />
      {(['EXPENSE', 'INCOME'] as const).map((type) => (
        <Select
          key={type}
          label={BULK_LABELS[type]}
          value={bulk[type] ?? ''}
          onChange={(event) => onBulkChange(type, event.target.value || null)}
        >
          <option value="">Escolha a categoria…</option>
          <CategoryOptions categories={categories} type={type} />
        </Select>
      ))}
    </div>
  );
}
