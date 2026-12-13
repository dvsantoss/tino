import { describe, expect, it } from 'vitest';

import { overviewQuerySchema } from './dashboard.schema.js';

const ID_A = '0193b3c4-0000-7000-8000-000000000001';
const ID_B = '0193b3c4-0000-7000-8000-000000000002';

describe('overviewQuerySchema', () => {
  it('separa as contas por vírgula, sem repetidas', () => {
    const result = overviewQuerySchema.parse({
      month: '2026-11',
      accounts: `${ID_A}, ${ID_B},${ID_A}`,
    });

    expect(result.accounts).toEqual([ID_A, ID_B]);
  });

  it('trata lista vazia como ausente', () => {
    expect(overviewQuerySchema.parse({ month: '2026-11', accounts: ',' }).accounts).toBeUndefined();
  });

  it.each([{ month: '2026-13' }, { month: '2026-11', accounts: 'abc' }, {}])(
    'recusa %o',
    (query) => {
      expect(overviewQuerySchema.safeParse(query).success).toBe(false);
    },
  );
});
