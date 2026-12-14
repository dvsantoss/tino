import { formatTag } from '@repo/shared';

import type { Tag } from '@/domains/tags/services/tags';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';

// As mesmas colunas da lista de categorias, com as ações no lugar do total do mês
const TAG_COLUMNS = 'grid-cols-[minmax(0,1fr)_70px_auto]';

type TagListProps = {
  tags: Tag[];
  onRename: (tag: Tag) => void;
  onDelete: (tag: Tag) => void;
};

export function TagList({ tags, onRename, onDelete }: TagListProps) {
  if (tags.length === 0) {
    return (
      <p className="type-body px-5 py-10 text-prose md:px-8">
        Nenhuma tag ainda. Crie uma no campo Tags de uma transação.
      </p>
    );
  }

  return (
    <>
      <div className={cn('grid gap-3 border-b border-line px-5 py-3 md:px-8', TAG_COLUMNS)}>
        <span className="type-label">Tag</span>
        <span className="type-label text-right">Lanç.</span>
        <span className="sr-only">Ações</span>
      </div>
      <ul aria-label="Tags">
        {tags.map((tag) => (
          <li
            key={tag.id}
            className={cn(
              'grid items-center gap-3 border-b border-surface-active px-5 py-2.5 md:px-8',
              TAG_COLUMNS,
            )}
          >
            <span className="truncate">{formatTag(tag.name)}</span>
            <span className="type-data text-right text-muted">{tag.transactionCount}</span>
            <span className="flex gap-2">
              <Button aria-label={`Renomear ${formatTag(tag.name)}`} onClick={() => onRename(tag)}>
                Renomear
              </Button>
              <Button aria-label={`Excluir ${formatTag(tag.name)}`} onClick={() => onDelete(tag)}>
                Excluir
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
