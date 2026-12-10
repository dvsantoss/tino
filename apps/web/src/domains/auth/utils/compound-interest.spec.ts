import { describe, expect, it } from 'vitest';

import {
  balanceAt,
  chartPaths,
  MONTHS,
  odometerChars,
  savedAt,
} from '@/domains/auth/utils/compound-interest';

function text(cents: number) {
  return odometerChars(cents)
    .map((item) => item.char)
    .join('');
}

function leadingZeros(cents: number) {
  return odometerChars(cents)
    .filter((item) => item.isLeadingZero)
    .map((item) => item.char)
    .join('');
}

describe('balanceAt', () => {
  it('começa em R$ 1.000,00 no mês 0', () => {
    expect(balanceAt(0)).toBe(100_000);
  });

  it('soma aporte e juros do mês: 1.000 × 1,008 + 200 = R$ 1.208,00', () => {
    expect(balanceAt(1)).toBe(120_800);
  });

  it('chega a R$ 42.645,23 em 10 anos (a mesma fórmula do artboard), sempre em centavos inteiros', () => {
    expect(balanceAt(MONTHS)).toBe(4_264_523);
    for (let month = 0; month <= MONTHS; month++) {
      expect(Number.isInteger(balanceAt(month))).toBe(true);
    }
  });

  it('rende mais do que foi guardado a partir do primeiro mês', () => {
    expect(balanceAt(0)).toBe(savedAt(0));
    expect(balanceAt(12)).toBeGreaterThan(savedAt(12));
  });
});

describe('savedAt', () => {
  it('é o depósito inicial mais R$ 200 por mês', () => {
    expect(savedAt(0)).toBe(100_000);
    expect(savedAt(120)).toBe(2_500_000);
  });
});

describe('odometerChars', () => {
  it('completa com zeros até 00.000,00 e apaga só os zeros à esquerda', () => {
    expect(text(100_000)).toBe('01.000,00');
    expect(leadingZeros(100_000)).toBe('0');
    expect(text(4_264_523)).toBe('42.645,23');
    expect(leadingZeros(4_264_523)).toBe('');
  });

  it('apaga também o ponto entre zeros à esquerda, mas nunca os centavos', () => {
    expect(text(50_000)).toBe('00.500,00');
    expect(leadingZeros(50_000)).toBe('00.');
    expect(text(0)).toBe('00.000,00');
    expect(leadingZeros(0)).toBe('00.000');
  });

  it('marca o que é dígito, para virar fita do odômetro', () => {
    expect(odometerChars(100_000).map((item) => item.isDigit)).toEqual([
      true,
      true,
      false,
      true,
      true,
      true,
      false,
      true,
      true,
    ]);
  });
});

describe('chartPaths', () => {
  it('tem um ponto por mês até o atual, começando no canto esquerdo', () => {
    const { balance, saved } = chartPaths(12);

    expect(balance.split(' L')).toHaveLength(13);
    expect(saved.split(' L')).toHaveLength(13);
    expect(balance.startsWith('M0.0 ')).toBe(true);
  });

  it('termina o mês final no canto superior direito', () => {
    expect(chartPaths(MONTHS).balance.endsWith('L600.0 4.0')).toBe(true);
  });

  it('fecha a área até a base do gráfico', () => {
    const { balance, area } = chartPaths(60);

    expect(area).toBe(`${balance} L300.0 90 L0 90 Z`);
  });
});
