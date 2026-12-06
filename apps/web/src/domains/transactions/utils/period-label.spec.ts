import { monthPeriod } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { periodLabel } from '@/domains/transactions/utils/period-label';

describe('periodLabel', () => {
  it('dá o mês por extenso no desktop e abreviado no celular, com maiúscula', () => {
    const december = monthPeriod('2026-12-06');

    expect(periodLabel(december)).toBe('Dezembro 2026');
    expect(periodLabel(december, true)).toBe('Dez 2026');
  });
});
