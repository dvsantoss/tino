import { TRANSACTION_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  filtersDraftSchema,
  type FiltersDraft,
} from '@/domains/transactions/schemas/statement-filters.schema';

const DRAFT: FiltersDraft = {
  periodMode: 'month',
  month: '2026-11-01',
  from: '',
  to: '',
  accountIds: ['a1'],
  categoryIds: [],
  tagIds: [],
  types: [],
  minAmount: '',
  maxAmount: '',
};

function errors(draft: FiltersDraft): Record<string, string> {
  const result = filtersDraftSchema.safeParse(draft);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
  );
}

describe('filtersDraftSchema', () => {
  it('converte o mês escolhido no mês inteiro e o valor vazio em sem limite', () => {
    expect(filtersDraftSchema.parse(DRAFT)).toEqual({
      period: { start: '2026-11-01', end: '2026-11-30' },
      accountIds: ['a1'],
      categoryIds: [],
      tagIds: [],
      types: [],
      minAmount: null,
      maxAmount: null,
    });
  });

  it('usa o intervalo personalizado e lê os valores em reais', () => {
    expect(
      filtersDraftSchema.parse({
        ...DRAFT,
        periodMode: 'custom',
        from: '2026-11-01',
        to: '2026-11-15',
        minAmount: '50',
        maxAmount: 'R$ 1.200,50',
        types: ['EXPENSE', 'INCOME', 'TRANSFER'],
      }),
    ).toMatchObject({
      period: { start: '2026-11-01', end: '2026-11-15' },
      minAmount: 5000,
      maxAmount: 120050,
      types: [],
    });
  });

  it('recusa intervalo invertido ou incompleto', () => {
    expect(
      errors({ ...DRAFT, periodMode: 'custom', from: '2026-11-15', to: '2026-11-01' }),
    ).toEqual({
      to: TRANSACTION_MESSAGES.periodOrderInvalid,
    });
    expect(errors({ ...DRAFT, periodMode: 'custom', from: '2026-11-15', to: '' })).toEqual({
      to: TRANSACTION_MESSAGES.dateInvalid,
    });
  });

  it('recusa valor que não é dinheiro e mínimo maior que o máximo', () => {
    expect(errors({ ...DRAFT, minAmount: 'abc' })).toEqual({
      minAmount: TRANSACTION_MESSAGES.amountInvalid,
    });
    expect(errors({ ...DRAFT, minAmount: '200', maxAmount: '100' })).toEqual({
      maxAmount: TRANSACTION_MESSAGES.amountRangeInvalid,
    });
  });
});
