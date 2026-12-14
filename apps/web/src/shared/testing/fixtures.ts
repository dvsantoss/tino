import { CATEGORY_COLORS } from '@repo/shared';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import type { EntryDetail, TransferDetail } from '@/domains/transactions/services/transactions';

// Dados mínimos para os testes; só o que importa ao cenário vem por parâmetro
export function account(overrides: Partial<Account> & Pick<Account, 'id' | 'name'>): Account {
  return {
    type: 'CHECKING',
    initialBalance: 0,
    archived: false,
    balance: 0,
    balanceHistory: Array<number>(7).fill(0),
    lastTransactionDate: null,
    ...overrides,
  };
}

export function category(overrides: Partial<Category> & Pick<Category, 'id' | 'name'>): Category {
  return {
    parentId: null,
    type: 'EXPENSE',
    color: CATEGORY_COLORS.food,
    transactionCount: 0,
    monthCount: 0,
    monthTotal: 0,
    ...overrides,
  };
}

export function transactionDetail(
  overrides: Partial<EntryDetail> & Pick<EntryDetail, 'id'>,
): EntryDetail {
  return {
    type: 'EXPENSE',
    amount: -38000,
    date: '2026-11-21',
    description: 'Ingresso festival',
    note: null,
    account: { id: 'card', name: 'Cartão de crédito', archived: false },
    category: { id: 'shows', label: 'Lazer › Shows e eventos', color: CATEGORY_COLORS.leisure },
    tags: [],
    categoryHistory: {
      name: 'Lazer',
      color: CATEGORY_COLORS.leisure,
      months: [
        '2026-06-01',
        '2026-07-01',
        '2026-08-01',
        '2026-09-01',
        '2026-10-01',
        '2026-11-01',
      ].map((month) => ({ month, total: 0 })),
    },
    ...overrides,
  };
}

export function transferDetail(
  overrides: Partial<TransferDetail> & Pick<TransferDetail, 'id'>,
): TransferDetail {
  return {
    type: 'TRANSFER',
    amount: 150000,
    date: '2026-11-21',
    description: 'Reserva do mês',
    note: null,
    account: { id: 'checking', name: 'Conta corrente', archived: false },
    toAccount: { id: 'reserve', name: 'Reserva', archived: false },
    tags: [],
    ...overrides,
  };
}
