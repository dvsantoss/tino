import { afterEach, describe, expect, it, vi } from 'vitest';

import { datesRange, importStatementUrl } from './import-links';

const BATCH = '0192f2c0-0000-7000-8000-000000000005';

describe('importStatementUrl', () => {
  afterEach(() => vi.useRealTimers());

  it('leva ao extrato com o período e o lote', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-19T15:00:00Z') });
    expect(importStatementUrl(BATCH, '2026-10-05', '2026-11-20')).toBe(
      `/transacoes?de=2026-10-05&ate=2026-11-20&importacao=${BATCH}`,
    );
  });
});

describe('datesRange', () => {
  it('acha a mais antiga e a mais recente', () => {
    expect(datesRange(['2026-11-20', '2026-10-05', '2026-11-01'])).toEqual({
      first: '2026-10-05',
      last: '2026-11-20',
    });
    expect(datesRange([])).toBeNull();
  });
});
