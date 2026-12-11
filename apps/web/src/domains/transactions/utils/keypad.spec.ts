import { describe, expect, it } from 'vitest';

import {
  amountToDigits,
  BACKSPACE_KEY,
  KEYPAD_KEYS,
  pressKey,
  pressKeyOnAmount,
} from '@/domains/transactions/utils/keypad';
import { digitsToAmount } from '@/shared/utils/amount-input';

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
});
