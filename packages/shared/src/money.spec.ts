import { describe, expect, it } from 'vitest';

import { amountSearchRange, formatBRL, toCents } from './money.ts';

const NBSP = '\u00A0';
const MINUS = '\u2212';

describe('toCents', () => {
  it.each([
    ['1.234,56', 123456],
    ['1234,56', 123456],
    ['R$ 1.234,56', 123456],
    [`R$${NBSP}1.234,56`, 123456],
    ['760', 76000],
    ['760,5', 76050],
    ['0,29', 29],
    ['0,07', 7],
    ['0', 0],
    ['0,00', 0],
    ['-0,00', 0],
    ['-12,30', -1230],
    [`${MINUS}12,30`, -1230],
    [`${MINUS}R$ 12,30`, -1230],
    ['R$ -12,30', -1230],
    ['+12,30', 1230],
    [' 12,30 ', 1230],
    ['12.30', 1230],
    ['12.3', 1230],
    ['1.234', 123400],
    ['1.234.567,89', 123456789],
  ])('lê %j como %i centavos', (text, cents) => {
    expect(toCents(text)).toBe(cents);
  });

  it.each([
    '12,345',
    '1.2345',
    '1.23.4',
    '1.234.56',
    '1,2,3',
    '12.345,6.7',
    '1234.567',
    ',50',
    '12,',
    'abc',
    '',
    '   ',
    'R$',
    '--12',
    '+-12',
    '-R$ -12',
    '12 30',
    '99999999999999999999',
  ])('recusa %j', (text) => {
    expect(toCents(text)).toBeNull();
  });

  it('não sofre com o erro de ponto flutuante de parseFloat × 100', () => {
    expect(parseFloat('0.29') * 100).not.toBe(29);
    expect(toCents('0,29')).toBe(29);
  });
});

describe('formatBRL', () => {
  it('formata centavos em reais', () => {
    expect(formatBRL(123456)).toBe(`R$${NBSP}1.234,56`);
    expect(formatBRL(5)).toBe(`R$${NBSP}0,05`);
    expect(formatBRL(100)).toBe(`R$${NBSP}1,00`);
    expect(formatBRL(123456789)).toBe(`R$${NBSP}1.234.567,89`);
  });

  it('usa o "−" tipográfico no negativo', () => {
    expect(formatBRL(-128490)).toBe(`${MINUS}R$${NBSP}1.284,90`);
  });

  it('com sinal sempre, mostra "+" no positivo e "−" no negativo', () => {
    expect(formatBRL(685000, { sign: 'always' })).toBe(`+R$${NBSP}6.850,00`);
    expect(formatBRL(-6860, { sign: 'always' })).toBe(`${MINUS}R$${NBSP}68,60`);
  });

  it('sem sinal, mostra só o módulo', () => {
    expect(formatBRL(-128490, { sign: 'none' })).toBe(`R$${NBSP}1.284,90`);
  });

  it.each(['auto', 'always', 'none'] as const)('zero não tem sinal no modo %s', (sign) => {
    expect(formatBRL(0, { sign })).toBe(`R$${NBSP}0,00`);
    expect(formatBRL(-0, { sign })).toBe(`R$${NBSP}0,00`);
  });

  it('sem centavos, arredonda ao real com ,50 para longe do zero', () => {
    expect(formatBRL(685000, { withCents: false })).toBe(`R$${NBSP}6.850`);
    expect(formatBRL(431240, { withCents: false })).toBe(`R$${NBSP}4.312`);
    expect(formatBRL(3050, { withCents: false })).toBe(`R$${NBSP}31`);
    expect(formatBRL(3049, { withCents: false })).toBe(`R$${NBSP}30`);
    expect(formatBRL(-3050, { withCents: false })).toBe(`${MINUS}R$${NBSP}31`);
  });

  it('sem centavos, um valor que arredonda para zero não tem sinal', () => {
    expect(formatBRL(-30, { withCents: false, sign: 'always' })).toBe(`R$${NBSP}0`);
  });

  it('sem símbolo, mostra só o número', () => {
    expect(formatBRL(1714565, { withSymbol: false })).toBe('17.145,65');
    expect(formatBRL(76000, { withSymbol: false })).toBe('760,00');
    expect(formatBRL(-1230, { withSymbol: false })).toBe(`${MINUS}12,30`);
  });

  it('combina sinal, centavos e símbolo', () => {
    expect(formatBRL(95000, { sign: 'always', withCents: false, withSymbol: false })).toBe('+950');
  });

  it.each([10.5, 0.1, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1])(
    'recusa %d, que não é inteiro seguro',
    (value) => {
      expect(() => formatBRL(value)).toThrow(RangeError);
    },
  );
});

describe('ida e volta', () => {
  it.each([0, 1, -1, 99, -99, 100, -100, 123456, -123456, 100000000, 214748364700])(
    'toCents(formatBRL(%i)) devolve o mesmo valor',
    (cents) => {
      expect(toCents(formatBRL(cents))).toBe(cents);
      expect(toCents(formatBRL(cents, { sign: 'always' }))).toBe(cents);
      expect(toCents(formatBRL(cents, { withSymbol: false }))).toBe(cents);
    },
  );
});

describe('amountSearchRange', () => {
  it.each([
    ['66', 6600, 6699],
    ['66,', 6600, 6699],
    ['66,6', 6660, 6669],
    ['66,60', 6660, 6660],
    ['68.6', 6860, 6869],
    ['1.234', 123400, 123499],
    ['R$ 66', 6600, 6699],
    [`${MINUS}66`, 6600, 6699],
    ['0', 0, 99],
  ])('%j cobre de %i a %i centavos', (text, min, max) => {
    expect(amountSearchRange(text)).toEqual({ min, max });
  });

  it.each(['', 'mercado', '66,601', 'R$'])('%j não é valor', (text) => {
    expect(amountSearchRange(text)).toBeNull();
  });
});
