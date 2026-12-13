import type { IsoDate } from '@repo/shared';

export const PLACES_LIMIT = 5;

export type PlaceTransaction = {
  description: string;
  // Centavos com sinal; o destino soma o valor absoluto
  amount: number;
  date: IsoDate;
  createdAt: Date;
};

export type Place = {
  // Texto da transação mais recente do grupo
  description: string;
  count: number;
  total: number;
  lastDate: IsoDate;
};

// "  Mércado  Central " e "mercado central" viram a mesma chave
export function normalizeDescription(description: string): string {
  return description
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

type Group = Place & { latest: PlaceTransaction };

// Maiores destinos pela descrição: total, depois quantidade, depois nome
export function groupPlaces(transactions: PlaceTransaction[], limit = PLACES_LIMIT): Place[] {
  const groups = new Map<string, Group>();

  for (const transaction of transactions) {
    const key = normalizeDescription(transaction.description);
    const group = groups.get(key);
    if (!group) {
      groups.set(key, {
        description: transaction.description.trim(),
        count: 1,
        total: Math.abs(transaction.amount),
        lastDate: transaction.date,
        latest: transaction,
      });
      continue;
    }
    group.count += 1;
    group.total += Math.abs(transaction.amount);
    if (isMoreRecent(transaction, group.latest)) {
      group.latest = transaction;
      group.lastDate = transaction.date;
      group.description = transaction.description.trim();
    }
  }

  return [...groups.values()]
    .sort(
      (a, b) =>
        b.total - a.total ||
        b.count - a.count ||
        a.description.localeCompare(b.description, 'pt-BR'),
    )
    .slice(0, limit)
    .map(({ description, count, total, lastDate }) => ({ description, count, total, lastDate }));
}

function isMoreRecent(candidate: PlaceTransaction, current: PlaceTransaction): boolean {
  if (candidate.date !== current.date) return candidate.date > current.date;
  return candidate.createdAt > current.createdAt;
}
