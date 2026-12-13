import { describe, expect, it } from 'vitest';

import { formatPercent } from '@/domains/dashboard/utils/percent';

describe('formatPercent', () => {
  it.each([
    [0.181, '18,1%'],
    [0.16, '16,0%'],
    [0.37, '37,0%'],
    [-0.052, '−5,2%'],
    [1.5, '150,0%'],
    [0, '0,0%'],
    [-0.0004, '0,0%'],
    [0.15967, '16,0%'],
  ])('%d vira %s', (ratio, text) => {
    expect(formatPercent(ratio)).toBe(text);
  });
});
