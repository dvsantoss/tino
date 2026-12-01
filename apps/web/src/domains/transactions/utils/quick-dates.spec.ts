import { describe, expect, it } from 'vitest';

import { formatDateRow, quickDateOf, quickDates } from '@/domains/transactions/utils/quick-dates';

// 22h de 30/11 em São Paulo: em UTC já é 01/12
const NIGHT_IN_SAO_PAULO = new Date('2026-12-01T01:00:00Z');
const NEW_YEAR = new Date('2027-01-01T12:00:00Z');

describe('quick-dates', () => {
  it('calcula Hoje e Ontem no fuso de São Paulo', () => {
    expect(quickDates(NIGHT_IN_SAO_PAULO)).toEqual({
      today: '2026-11-30',
      yesterday: '2026-11-29',
    });
  });

  it('atravessa a virada do ano', () => {
    expect(quickDates(NEW_YEAR)).toEqual({ today: '2027-01-01', yesterday: '2026-12-31' });
  });

  it('reconhece Hoje e Ontem e devolve null para outro dia', () => {
    expect(quickDateOf('2026-11-30', NIGHT_IN_SAO_PAULO)).toBe('today');
    expect(quickDateOf('2026-11-29', NIGHT_IN_SAO_PAULO)).toBe('yesterday');
    expect(quickDateOf('2026-12-01', NIGHT_IN_SAO_PAULO)).toBeNull();
  });

  it('monta a linha Data do celular', () => {
    expect(formatDateRow('2026-11-29', NIGHT_IN_SAO_PAULO)).toBe('Ontem, 29 nov');
    expect(formatDateRow('2026-11-30', NIGHT_IN_SAO_PAULO)).toBe('Hoje, 30 nov');
    expect(formatDateRow('2026-11-21', NIGHT_IN_SAO_PAULO)).toBe('21 nov');
    expect(formatDateRow('2026-12-31', NEW_YEAR)).toBe('Ontem, 31 dez 2026');
  });
});
