// Opções de cor de categoria; a tela pinta a cor gravada em cada categoria
export const CATEGORY_COLORS = {
  housing: '#6E7FD9',
  food: '#E0A44A',
  transport: '#4FA3C7',
  leisure: '#D9779C',
  health: '#9B85D6',
  subscriptions: '#4FB3A2',
  other: '#A3A39E',
  income: '#17794A',
  // Opções extras, sem categoria padrão; completam a linha do seletor
  coral: '#DE6B5E',
  olive: '#9AAE55',
  brown: '#A9785A',
  magenta: '#C05FB0',
  navy: '#3F5E9C',
} as const;

export type CategoryColorKey = keyof typeof CATEGORY_COLORS;
