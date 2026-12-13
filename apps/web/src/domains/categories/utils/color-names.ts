import { CATEGORY_COLORS, type CategoryColorKey } from '@repo/shared';

// Nome falado de cada cor da paleta, para quem não vê a amostra
const COLOR_NAMES: Record<CategoryColorKey, string> = {
  housing: 'Índigo',
  food: 'Âmbar',
  transport: 'Azul',
  leisure: 'Rosa',
  health: 'Violeta',
  subscriptions: 'Verde-água',
  other: 'Cinza',
  income: 'Verde',
  coral: 'Coral',
  olive: 'Oliva',
  brown: 'Marrom',
  magenta: 'Magenta',
  navy: 'Azul-marinho',
};

export const COLOR_OPTIONS = (Object.keys(CATEGORY_COLORS) as CategoryColorKey[]).map((key) => ({
  value: CATEGORY_COLORS[key],
  name: COLOR_NAMES[key],
}));
