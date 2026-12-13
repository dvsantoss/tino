import { describe, expect, it } from 'vitest';

import { recentDayLabel } from '@/domains/dashboard/utils/recent-labels';

describe('recentDayLabel', () => {
  it.each([
    ['2026-11-22', '2026-11-22', 'Hoje'],
    ['2026-11-21', '2026-11-22', 'Ontem'],
    ['2026-11-20', '2026-11-22', '20 nov'],
    ['2026-10-31', '2026-11-01', 'Ontem'],
    ['2026-10-30', '2026-11-01', '30 out'],
  ])('%s com hoje em %s → %s', (date, today, expected) => {
    expect(recentDayLabel(date, today)).toBe(expected);
  });
});
