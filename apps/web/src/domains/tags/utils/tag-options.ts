import { normalizeTagName, tagKey } from '@repo/shared';

export type TagOption = { kind: 'existing' | 'create'; name: string };

export const MAX_SUGGESTIONS = 8;

// O texto digitado comparado como chave: "#Viágem" acha "viagem-recife"
function searchKey(text: string): string {
  return tagKey(text.trim().replace(/^#+/, '').replace(/\s+/g, '-'));
}

// Tags que batem, na ordem de uso, sem as já escolhidas; e "Criar" quando o nome é novo e válido
export function tagOptions(text: string, tags: { name: string }[], chosen: string[]): TagOption[] {
  const chosenKeys = new Set(chosen.map(tagKey));
  const query = searchKey(text);
  const matches = tags
    .filter(({ name }) => !chosenKeys.has(tagKey(name)) && tagKey(name).includes(query))
    .slice(0, MAX_SUGGESTIONS)
    .map(({ name }): TagOption => ({ kind: 'existing', name }));

  const name = normalizeTagName(text);
  const isNew =
    name !== null &&
    !chosenKeys.has(tagKey(name)) &&
    !tags.some((tag) => tagKey(tag.name) === tagKey(name));

  return isNew ? [...matches, { kind: 'create', name }] : matches;
}

// Nome digitado que já existe com outra grafia usa a grafia guardada
export function existingSpelling(name: string, tags: { name: string }[]): string {
  return tags.find((tag) => tagKey(tag.name) === tagKey(name))?.name ?? name;
}
