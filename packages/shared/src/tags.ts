export const TAG_NAME_MAX_LENGTH = 30;

export const MAX_TAGS_PER_TRANSACTION = 10;

const TAG_NAME_PATTERN = /^[\p{L}\p{N}-]+$/u;

// Regras iguais no campo de tags e na API
export const TAG_MESSAGES = {
  nameInvalid: `Use letras, números e hífen, até ${TAG_NAME_MAX_LENGTH} caracteres.`,
  tooMany: `Use até ${MAX_TAGS_PER_TRANSACTION} tags por transação.`,
  nameTaken: (name: string) => `Já existe a tag ${formatTag(name)}.`,
  tagNotFound: 'Tag não encontrada.',
} as const;

// "#Viagem Recife" vira "Viagem-Recife"; null quando não serve como nome
export function normalizeTagName(input: string): string | null {
  const name = input.trim().replace(/^#+/, '').trim().replace(/\s+/g, '-');
  if (name.length === 0 || name.length > TAG_NAME_MAX_LENGTH) return null;
  return TAG_NAME_PATTERN.test(name) ? name : null;
}

// Chave de unicidade: "Viágem" e "viagem" são a mesma tag
export function tagKey(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function formatTag(name: string): string {
  return `#${name}`;
}
