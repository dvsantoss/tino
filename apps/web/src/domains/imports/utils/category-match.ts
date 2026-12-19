import { foldText, IMPORT_MESSAGES, type EntryType } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';

export type CategoryMatch =
  { categoryId: string; warning: null } | { categoryId: null; warning: string };

const SEPARATOR = /\s*[›>]\s*/;

function found(category: Category, type: EntryType, text: string): CategoryMatch {
  return category.type === type
    ? { categoryId: category.id, warning: null }
    : { categoryId: null, warning: IMPORT_MESSAGES.categoryWrongType(text, category.type) };
}

// Texto da coluna categoria → id, sem acento, maiúscula e espaços extras; o tipo vem do sinal da linha
export function matchCategory(
  text: string,
  type: EntryType,
  categories: Category[],
): CategoryMatch {
  const name = text.trim();
  if (name === '') return { categoryId: null, warning: IMPORT_MESSAGES.categoryRequired };
  const notFound: CategoryMatch = {
    categoryId: null,
    warning: IMPORT_MESSAGES.categoryNotFound(name),
  };

  const parts = name.split(SEPARATOR).map(foldText);
  const nameOf = (category: Category) => foldText(category.name);

  if (parts.length === 2) {
    const [parentName, childName] = parts;
    const child = categories.find((category) => {
      const parent = categories.find((other) => other.id === category.parentId);
      return parent && nameOf(parent) === parentName && nameOf(category) === childName;
    });
    return child ? found(child, type, name) : notFound;
  }
  if (parts.length > 2) return notFound;

  const [folded] = parts;
  const topLevel = categories.filter(
    (category) => category.parentId === null && nameOf(category) === folded,
  );
  const ofType = topLevel.find((category) => category.type === type);
  if (ofType) return found(ofType, type, name);

  // Só a subcategoria vale quando o nome é único entre as do tipo da linha
  const subcategories = categories.filter(
    (category) => category.parentId !== null && nameOf(category) === folded,
  );
  const subOfType = subcategories.filter((category) => category.type === type);
  if (subOfType.length === 1) return found(subOfType[0]!, type, name);
  if (subOfType.length > 1) return notFound;

  const otherType = topLevel[0] ?? subcategories[0];
  return otherType ? found(otherType, type, name) : notFound;
}
