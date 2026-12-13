import { CATEGORY_COLORS, type CategoryColorKey } from '@repo/shared';

import { ShowcaseSection } from '@/domains/design/components/ShowcaseSection';

const CATEGORY_LABELS: Record<CategoryColorKey, string> = {
  housing: 'Moradia',
  food: 'Alimentação',
  transport: 'Transporte',
  leisure: 'Lazer',
  health: 'Saúde',
  subscriptions: 'Assinaturas',
  other: 'Outros',
  income: 'Receita',
  coral: 'Coral',
  olive: 'Oliva',
  brown: 'Marrom',
  magenta: 'Magenta',
  navy: 'Azul-marinho',
};

const CATEGORY_KEYS = Object.keys(CATEGORY_COLORS) as CategoryColorKey[];

export function CategoryPaletteSection() {
  return (
    <ShowcaseSection
      title="Paleta de categorias"
      description="Cor é dado da categoria: a tela pinta a amostra com a cor gravada. As 8 primeiras são as do design e do seed; as 5 últimas completam a linha do seletor."
    >
      <ul className="flex flex-wrap gap-x-8 gap-y-3">
        {CATEGORY_KEYS.map((key) => (
          <li key={key} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="size-3 flex-none"
              style={{ backgroundColor: CATEGORY_COLORS[key] }}
            />
            <span>{CATEGORY_LABELS[key]}</span>
            <span className="type-note text-muted">{CATEGORY_COLORS[key]}</span>
          </li>
        ))}
      </ul>
    </ShowcaseSection>
  );
}
