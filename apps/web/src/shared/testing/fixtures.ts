import { CATEGORY_COLORS } from '@repo/shared';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';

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
