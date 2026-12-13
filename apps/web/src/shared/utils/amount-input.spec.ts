import { describe, expect, it } from 'vitest';

import {
  addToAmount,
  digitsToAmount,
  formatTypedAmount,
  formatTypedSignedAmount,
} from '@/shared/utils/amount-input';

describe('amount-input', () => {
  it('formata centavos soltos e milhares', () => {
    expect(digitsToAmount('5')).toBe('0,05');
    expect(digitsToAmount('123456')).toBe('1.234,56');
    expect(digitsToAmount('')).toBe('');
    expect(digitsToAmount('999999999')).toBe('9.999.999,99');
  });

  it('formata o que é digitado, com vírgula e ponto automáticos', () => {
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

  it('soma ao valor do campo, começando do zero quando vazio', () => {
    expect(addToAmount('', 1000)).toBe('10,00');
    expect(addToAmount('10,00', 1000)).toBe('20,00');
    expect(addToAmount('1.234,56', 1000)).toBe('1.244,56');
    expect(addToAmount('9.999.995,00', 1000)).toBe('9.999.999,99');
  });

  it('com sinal, mantém o "−" do começo e formata o resto', () => {
    expect(formatTypedSignedAmount('-')).toBe('−');
    expect(formatTypedSignedAmount('−5')).toBe('−0,05');
    expect(formatTypedSignedAmount('-1.234,567')).toBe('−12.345,67');
    expect(formatTypedSignedAmount('−1.284,90')).toBe('−1.284,90');
    expect(formatTypedSignedAmount('1.284,90')).toBe('1.284,90');
    expect(formatTypedSignedAmount('12-3')).toBe('1,23');
    expect(formatTypedSignedAmount('')).toBe('');
  });
});
