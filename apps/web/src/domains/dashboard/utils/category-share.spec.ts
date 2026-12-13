import { describe, expect, it } from 'vitest';

import { formatCategoryShare } from '@/domains/dashboard/utils/category-share';

describe('formatCategoryShare', () => {
  it.each([
    [165000 / 431240, '38,3%', '38%'],
    [18600 / 431240, '4,3%', '4%'],
    [1, '100,0%', '100%'],
    [0.004, '0,4%', '< 1%'],
    [0.0004, '< 0,1%', '< 1%'],
    [0, '0,0%', '0%'],
  ])('%d vira %s no desktop e %s no celular', (share, tenths, integer) => {
    expect(formatCategoryShare(share, 'tenths')).toBe(tenths);
    expect(formatCategoryShare(share, 'integer')).toBe(integer);
  });
});
