import { CATEGORY_COLORS, formatBRL, formatTag, type TransactionType } from '@repo/shared';

import type { TransactionListItem } from '@/domains/transactions/services/transactions';

export type AmountTone = 'positive' | 'neutral' | 'muted';

export const AMOUNT_TONE_CLASSES: Record<AmountTone, string | undefined> = {
  positive: 'text-positive',
  neutral: undefined,
  muted: 'text-muted',
};

// Receita "+R$" verde, despesa "−R$" em tinta, transferência "⇄ R$" em cinza
export function amountDisplay({ type, amount }: TransactionListItem): {
  text: string;
  tone: AmountTone;
} {
  if (type === 'TRANSFER') {
    return { text: `⇄ ${formatBRL(amount, { sign: 'none' })}`, tone: 'muted' };
  }
  if (type === 'INCOME') return { text: formatBRL(amount, { sign: 'always' }), tone: 'positive' };
  return { text: formatBRL(amount), tone: 'neutral' };
}

// Prefixo do valor no formulário: a despesa sai, a receita entra, a transferência só move
export function amountPrefix(type: TransactionType): string {
  if (type === 'EXPENSE') return '−R$';
  if (type === 'INCOME') return '+R$';
  return 'R$';
}

export const TRANSFER_LABEL = 'Transferência';

export const MAX_ROW_TAGS = 3;

// "#viagem-recife #namorada +2"; vazio sem tags
export function tagsDisplay({ tags }: Pick<TransactionListItem, 'tags'>): string {
  const shown = tags.slice(0, MAX_ROW_TAGS).map(({ name }) => formatTag(name));
  const rest = tags.length - shown.length;
  return [...shown, ...(rest > 0 ? [`+${rest}`] : [])].join(' ');
}

export function categoryDisplay({ category }: TransactionListItem): {
  label: string;
  color: string;
} {
  return category ?? { label: TRANSFER_LABEL, color: CATEGORY_COLORS.other };
}

// Na transferência, "Origem → Destino"
export function accountDisplay({ account, toAccount }: TransactionListItem): string {
  return toAccount ? `${account.name} → ${toAccount.name}` : account.name;
}

// Dia só com transferências não tem total
export function dayTotalDisplay(total: number | null): string {
  return total === null ? '—' : formatBRL(total, { sign: 'always' });
}

export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
