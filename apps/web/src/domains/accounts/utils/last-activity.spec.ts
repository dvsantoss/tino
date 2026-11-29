import { describe, expect, it } from 'vitest';

import { formatLastActivity } from '@/domains/accounts/utils/last-activity';

const DAY = '2026-11-28';

describe('formatLastActivity', () => {
  it.each([
    ['2026-11-28', 'hoje'],
    ['2026-11-27', 'ontem'],
    ['2026-11-26', 'há 2 dias'],
    ['2026-11-22', 'há 6 dias'],
    ['2026-11-21', '21 nov'],
    ['2026-11-12', '12 nov'],
    ['2025-11-12', '12 nov 2025'],
    [null, 'sem transações'],
  ])('%s → %s', (date, expected) => {
    expect(formatLastActivity(date, DAY)).toBe(expected);
  });

  it('data de dezembro lida em janeiro é de outro ano', () => {
    expect(formatLastActivity('2025-12-20', '2026-01-10')).toBe('20 dez 2025');
  });
});
