import { CATEGORY_COLORS } from './category-colors.ts';

// Mesmos valores do enum no banco; despesas primeiro, como as abas da tela
export const CATEGORY_TYPES = ['EXPENSE', 'INCOME'] as const;

export type CategoryType = (typeof CATEGORY_TYPES)[number];

export const CATEGORY_NAME_MAX_LENGTH = 40;

// Opções do seletor de cor; o z.enum precisa de uma tupla não vazia
export const CATEGORY_COLOR_VALUES = Object.values(CATEGORY_COLORS) as [
  (typeof CATEGORY_COLORS)[keyof typeof CATEGORY_COLORS],
  ...(typeof CATEGORY_COLORS)[keyof typeof CATEGORY_COLORS][],
];

// Regras iguais no formulário e na API: as duas validações usam estas mensagens
export const CATEGORY_MESSAGES = {
  nameRequired: 'Informe o nome da categoria.',
  nameTooLong: `Use até ${CATEGORY_NAME_MAX_LENGTH} caracteres.`,
  nameTaken: 'Já existe uma categoria com esse nome.',
  typeRequired: 'Escolha o tipo da categoria.',
  colorInvalid: 'Escolha uma das cores disponíveis.',
  nestedSubcategory: 'Subcategorias não podem ter subcategorias.',
  subcategoryColor: 'A cor da subcategoria segue a da categoria.',
  moveToRequired: 'Escolha para onde mover as transações.',
  moveToInvalid: 'Escolha outra categoria do mesmo tipo.',
  notFound: 'Categoria não encontrada.',
} as const;
