import { describe, expect, it } from 'vitest';

import { parseTrendChart, serializeTrendChart } from '@/domains/dashboard/utils/trend-chart-type';

const params = (query: string) => new URLSearchParams(query);

describe('tipo de gráfico', () => {
  it('lê "saldo" e "categorias"; sem parâmetro, é receitas × despesas', () => {
    expect(parseTrendChart(params('grafico=saldo'))).toBe('balance');
    expect(parseTrendChart(params('grafico=categorias'))).toBe('categories');
    expect(parseTrendChart(params(''))).toBe('income-expense');
  });

  it('ignora valor desconhecido', () => {
    expect(parseTrendChart(params('grafico=pizza'))).toBe('income-expense');
  });

  it('não escreve o padrão', () => {
    expect(serializeTrendChart('income-expense')).toBe('');
    expect(serializeTrendChart('balance')).toBe('grafico=saldo');
    expect(serializeTrendChart('categories')).toBe('grafico=categorias');
  });
});
