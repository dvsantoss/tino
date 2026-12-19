import { IMPORT_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { parseImportAmount, parseImportDate, rowFieldError } from './import-rows';

const valid = { date: '01/11/2026', amount: '-68,60', description: 'Mercado', note: '' };

describe('parseImportDate', () => {
  it('aceita DD/MM/AAAA e AAAA-MM-DD', () => {
    expect(parseImportDate('01/11/2026')).toBe('2026-11-01');
    expect(parseImportDate(' 2026-11-01 ')).toBe('2026-11-01');
  });

  it('recusa dia que não existe e outros formatos', () => {
    expect(parseImportDate('31/02/2026')).toBeNull();
    expect(parseImportDate('2026/11/01')).toBeNull();
    expect(parseImportDate('')).toBeNull();
  });
});

describe('parseImportAmount', () => {
  it('aceita os formatos do layout, com sinal', () => {
    expect(parseImportAmount('-68,60')).toBe(-6860);
    expect(parseImportAmount('68.60')).toBe(6860);
    expect(parseImportAmount('R$ -68,60')).toBe(-6860);
    expect(parseImportAmount('-R$ 1.234,56')).toBe(-123456);
  });
});

describe('rowFieldError', () => {
  it('linha certa não tem erro', () => {
    expect(rowFieldError(valid)).toBeNull();
  });

  it.each([
    ['data inválida', { date: '32/01/2026' }, IMPORT_MESSAGES.dateInvalid],
    ['valor inválido', { amount: 'abc' }, IMPORT_MESSAGES.amountInvalid],
    ['valor zerado', { amount: '0,00' }, IMPORT_MESSAGES.amountZero],
    ['valor acima do máximo', { amount: '-10.000.000,01' }, IMPORT_MESSAGES.amountTooLarge],
    ['descrição vazia', { description: '  ' }, IMPORT_MESSAGES.descriptionRequired],
    ['descrição longa', { description: 'a'.repeat(81) }, IMPORT_MESSAGES.descriptionTooLong],
    ['nota longa', { note: 'a'.repeat(501) }, IMPORT_MESSAGES.noteTooLong],
  ])('aponta %s', (_, change, message) => {
    expect(rowFieldError({ ...valid, ...change })).toBe(message);
  });

  it('aceita os limites exatos', () => {
    expect(
      rowFieldError({ ...valid, description: 'a'.repeat(80), note: 'a'.repeat(500) }),
    ).toBeNull();
  });
});
