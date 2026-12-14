import { formatBRL, formatDate, formatTag, type Period, type TransactionType } from '@repo/shared';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import type { TagRef } from '@/domains/tags/services/tags';
import { periodLabel } from '@/domains/transactions/utils/period-label';
import { isFullMonth } from '@/domains/transactions/utils/statement-filters';

export const TYPE_LABELS: Record<TransactionType, string> = {
  INCOME: 'Receita',
  EXPENSE: 'Despesa',
  TRANSFER: 'Transferência',
};

export const TYPE_ORDER: TransactionType[] = ['INCOME', 'EXPENSE', 'TRANSFER'];

// Mês inteiro como na T15 ("Novembro 2026"); intervalo como "01/11 – 15/11/2026"
export function periodChipLabel(period: Period, short = false): string {
  if (isFullMonth(period)) return periodLabel(period, short);
  if (period.start === period.end) return formatDate(period.start, 'numeric');
  return `${formatDate(period.start, 'numericDayMonth')} – ${formatDate(period.end, 'numeric')}`;
}

// "Lazer" ou "Lazer › Shows", como no extrato
export function categoryLabel(category: Category, categories: Category[]): string {
  const parent = categories.find((candidate) => candidate.id === category.parentId);
  return parent ? `${parent.name} › ${category.name}` : category.name;
}

// Só entra no texto o que existe: id desconhecido na URL não vira chip
export function accountsChipLabel(ids: string[], accounts: Account[]): string | null {
  const known = accounts.filter((account) => ids.includes(account.id));
  if (known.length === 0) return null;
  return known.length === 1 ? `Conta: ${known[0]!.name}` : `Conta: ${known.length} contas`;
}

export function categoriesChipLabel(ids: string[], categories: Category[]): string | null {
  const known = categories.filter((category) => ids.includes(category.id));
  if (known.length === 0) return null;
  return known.length === 1
    ? `Categoria: ${categoryLabel(known[0]!, categories)}`
    : `Categoria: ${known.length} categorias`;
}

export function tagsChipLabel(ids: string[], tags: TagRef[]): string | null {
  const known = tags.filter((tag) => ids.includes(tag.id));
  if (known.length === 0) return null;
  return known.length === 1 ? `Tag: ${formatTag(known[0]!.name)}` : `Tag: ${known.length} tags`;
}

export function typesChipLabel(types: TransactionType[]): string | null {
  if (types.length === 0) return null;
  const names = TYPE_ORDER.filter((type) => types.includes(type)).map((type) => TYPE_LABELS[type]);
  return `Tipo: ${names.join(', ')}`;
}

// Centavos só quando há: "R$ 50", "R$ 50,50"
function amountText(cents: number): string {
  return formatBRL(cents, { withCents: cents % 100 !== 0 });
}

export function amountChipLabel(min: number | null, max: number | null): string | null {
  if (min !== null && max !== null) return `Valor: ${amountText(min)} – ${amountText(max)}`;
  if (min !== null) return `Valor: a partir de ${amountText(min)}`;
  if (max !== null) return `Valor: até ${amountText(max)}`;
  return null;
}
