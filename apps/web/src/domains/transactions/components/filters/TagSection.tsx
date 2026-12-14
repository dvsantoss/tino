import { formatTag } from '@repo/shared';

import type { Tag } from '@/domains/tags/services/tags';
import {
  CheckboxRow,
  FilterFieldset,
  toggle,
} from '@/domains/transactions/components/filters/FilterFieldset';

type TagSectionProps = {
  tags: Tag[];
  selected: string[];
  onChange: (tagIds: string[]) => void;
};

// Na ordem de uso, como no campo de tags
export function TagSection({ tags, selected, onChange }: TagSectionProps) {
  return (
    <FilterFieldset section="tag" legend="Tags">
      {tags.length === 0 && <p className="type-note text-muted">Nenhuma tag ainda.</p>}
      {tags.map((tag) => (
        <CheckboxRow
          key={tag.id}
          label={formatTag(tag.name)}
          checked={selected.includes(tag.id)}
          onChange={(checked) => onChange(toggle(selected, tag.id, checked))}
        />
      ))}
    </FilterFieldset>
  );
}
