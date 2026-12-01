import { describe, expect, it } from 'vitest';

import {
  amountToDigits,
  BACKSPACE_KEY,
  digitsToAmount,
  formatTypedAmount,
  KEYPAD_KEYS,
  pressKey,
  pressKeyOnAmount,
} from '@/domains/transactions/utils/keypad';

function typeKeys(keys: string[]): string {
  return keys.reduce(pressKey, '');
}

describe('keypad', () => {
  it('tem as 12 teclas do artboard, na ordem', () => {
    expect(KEYPAD_KEYS).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫']);
  });

  it('monta o valor em centavos', () => {
    const digits = typeKeys(['7', '6', '0', '0', '0']);
    expect(digits).toBe('76000');
    expect(digitsToAmount(digits)).toBe('760,00');
  });

  it('formata centavos soltos e milhares', () => {
    expect(digitsToAmount('5')).toBe('0,05');
    expect(digitsToAmount('123456')).toBe('1.234,56');
  });

  it('ignora zeros à esquerda e aceita 00', () => {
    expect(typeKeys(['0', '0', '0'])).toBe('');
    expect(typeKeys(['1', '00'])).toBe('100');
  });

  it('apaga o último dígito e fica vazio no fim', () => {
    expect(typeKeys(['1', '2', BACKSPACE_KEY])).toBe('1');
    expect(typeKeys([BACKSPACE_KEY])).toBe('');
    expect(digitsToAmount('')).toBe('');
  });

  it('para em 9 dígitos', () => {
    const full = typeKeys(['9', '9', '9', '9', '9', '9', '9', '9', '9']);
    expect(pressKey(full, '1')).toBe(full);
    expect(pressKey('99999999', '00')).toBe('99999999');
    expect(digitsToAmount(full)).toBe('9.999.999,99');
  });

  it('continua do valor que já está no formulário', () => {
    expect(amountToDigits('760,00')).toBe('76000');
    expect(amountToDigits('')).toBe('');
    expect(amountToDigits('abc')).toBe('');
    expect(pressKeyOnAmount('7,60', '0')).toBe('76,00');
    expect(pressKeyOnAmount('0,05', BACKSPACE_KEY)).toBe('');
  });

  it('formata o que é digitado no desktop, com vírgula e ponto automáticos', () => {
    expect(formatTypedAmount('7')).toBe('0,07');
    expect(formatTypedAmount('0,076')).toBe('0,76');
    expect(formatTypedAmount('7,606')).toBe('76,06');
    expect(formatTypedAmount('123456')).toBe('1.234,56');
    expect(formatTypedAmount('1.234,567')).toBe('12.345,67');
  });

  it('apaga para vazio, ignora letras e para em 9 dígitos', () => {
    expect(formatTypedAmount('0,0')).toBe('');
    expect(formatTypedAmount('')).toBe('');
    expect(formatTypedAmount('abc')).toBe('');
    expect(formatTypedAmount('9.999.999,999')).toBe('9.999.999,99');
  });
});
