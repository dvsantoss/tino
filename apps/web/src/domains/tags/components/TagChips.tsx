import { formatTag } from '@repo/shared';

import type { TagRef } from '@/domains/tags/services/tags';

type TagChipsProps = {
  tags: Pick<TagRef, 'name'>[];
  // Com ela, cada etiqueta ganha o "×"
  onRemove?: (name: string) => void;
};

// As etiquetas do detalhe, no estilo do #viagem-recife do artboard
export function TagChips({ tags, onRemove }: TagChipsProps) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Tags" className="contents">
      {tags.map(({ name }) => (
        <li
          key={name}
          className="inline-flex items-center gap-1 border border-line px-2.5 py-1 text-[13px]"
        >
          {formatTag(name)}
          {onRemove && (
            <button
              type="button"
              aria-label={`Remover ${formatTag(name)}`}
              onClick={() => onRemove(name)}
              className="focus-ring -mr-1 px-1 text-muted hover:text-ink"
            >
              ×
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
