import { describe, expect, it } from 'vitest';

import type { CategoryDetail } from '@/domains/categories/services/categories';
import {
  averageLabel,
  budgetUsageLabel,
  comparisonLabel,
  countLabel,
  entryCountLabel,
  monthComparison,
  placeHint,
  roundBRL,
  shareLabel,
  statementHref,
  subcategoryBars,
  typeShare,
  typeTotalLabel,
  yearAverage,
  yearChart,
} from '@/domains/categories/utils/category-detail';

const NBSP = '\u00a0';

const MONTHS = [
  '2025-12-01',
  '2026-01-01',
  '2026-02-01',
  '2026-03-01',
  '2026-04-01',
  '2026-05-01',
  '2026-06-01',
  '2026-07-01',
  '2026-08-01',
  '2026-09-01',
  '2026-10-01',
  '2026-11-01',
];

// Totais dos 12 meses, do mais antigo ao atual
function detail(totals: number[], overrides: Partial<CategoryDetail> = {}): CategoryDetail {
  return {
    id: 'food',
    month: '2026-11-01',
    months: MONTHS.map((month, index) => ({ month, total: totals[index] ?? 0, count: 1 })),
    typeMonthTotal: 0,
    budget: null,
    subcategories: [],
    places: [],
    ...overrides,
  };
}

const withLastTwo = (previous: number, current: number) =>
  detail([...Array<number>(10).fill(0), previous, current]);

describe('monthComparison', () => {
  it('mostra a subida da despesa em alerta', () => {
    const comparison = monthComparison(withLastTwo(100000, 112800), 'EXPENSE');

    expect(comparison).toMatchObject({ direction: 'up', previousTotal: 100000, tone: 'alert' });
    expect(comparisonLabel(comparison!)).toBe('↑ 12,8% vs outubro');
  });

  it('mostra a queda da despesa em positivo', () => {
    const comparison = monthComparison(withLastTwo(100000, 95900), 'EXPENSE');

    expect(comparison).toMatchObject({ direction: 'down', tone: 'positive' });
    expect(comparisonLabel(comparison!)).toBe('↓ 4,1% vs outubro');
  });

  it('inverte o tom na receita', () => {
    expect(monthComparison(withLastTwo(1000, 2000), 'INCOME')?.tone).toBe('positive');
    expect(monthComparison(withLastTwo(2000, 1000), 'INCOME')?.tone).toBe('alert');
  });

  it('mostra "=" sem cor quando não muda', () => {
    const comparison = monthComparison(withLastTwo(100000, 100004), 'EXPENSE');

    expect(comparison).toMatchObject({ direction: 'equal', tone: 'muted' });
    expect(comparisonLabel(comparison!)).toBe('= 0,0% vs outubro');
  });

  it('some sem lançamento no mês anterior', () => {
    expect(monthComparison(withLastTwo(0, 5000), 'EXPENSE')).toBeNull();
  });
});

describe('participação', () => {
  it('divide o total da categoria pelo total do tipo', () => {
    const share = typeShare({ ...withLastTwo(0, 23700), typeMonthTotal: 100000 });

    expect(share).toBeCloseTo(0.237);
    expect(shareLabel(share!, 'EXPENSE')).toBe('23,7% dos seus gastos');
    expect(shareLabel(0.4, 'INCOME')).toBe('40,0% das suas receitas');
  });

  it('é null sem lançamento no mês', () => {
    expect(typeShare({ ...withLastTwo(100, 0), typeMonthTotal: 5000 })).toBeNull();
  });

  it('nomeia o total do tipo no mês', () => {
    expect(typeTotalLabel('EXPENSE', '2026-11-01')).toBe('Seus gastos em novembro');
    expect(typeTotalLabel('INCOME', '2026-11-01')).toBe('Suas receitas em novembro');
  });
});

describe('gráfico de 12 meses', () => {
  it('faz a média dos 12, contando o atual e os vazios', () => {
    expect(yearAverage(detail([1200, ...Array<number>(10).fill(0), 1200]).months)).toBe(200);
    expect(yearAverage(detail([]).months)).toBeNull();
  });

  it('mede as barras pelo maior mês e destaca o atual', () => {
    const { bars, budgetHeight } = yearChart(detail([500, ...Array<number>(10).fill(0), 1000]));

    expect(bars).toHaveLength(12);
    expect(bars[0]).toMatchObject({ label: 'dez', initial: 'd', height: 50, current: false });
    expect(bars[11]).toMatchObject({ label: 'nov', height: 100, current: true });
    expect(budgetHeight).toBeNull();
  });

  it('leva a escala até o orçamento quando ele é maior', () => {
    const { bars, budgetHeight } = yearChart(
      detail([...Array<number>(11).fill(0), 1000], { budget: 2000 }),
    );

    expect(bars[11]?.height).toBe(50);
    expect(budgetHeight).toBe(100);
  });

  it('deixa as barras zeradas sem nenhum lançamento', () => {
    expect(yearChart(detail([])).bars.every(({ height }) => height === 0)).toBe(true);
  });

  it('compara o mês com a média', () => {
    expect(averageLabel(10840, 10000)).toBe('8,4% acima da média');
    expect(averageLabel(5000, 10000)).toBe('50,0% abaixo da média');
    expect(averageLabel(10400, 10000)).toBe('na média');
    expect(averageLabel(100, null)).toBeNull();
  });

  it('mostra o uso do orçamento', () => {
    expect(budgetUsageLabel(102060, 90000)).toBe('113,4% do orçamento');
  });

  it('esconde os centavos do valor redondo', () => {
    expect(roundBRL(90000)).toBe(`R$${NBSP}900`);
    expect(roundBRL(92295)).toBe(`R$${NBSP}922,95`);
  });
});

describe('subcategoryBars', () => {
  it('mede cada subcategoria pelo total da categoria', () => {
    const bars = subcategoryBars(
      detail([...Array<number>(11).fill(0), 10000], {
        subcategories: [
          { id: 'market', name: 'Mercado', total: 6000, count: 6 },
          { id: 'bakery', name: 'Padaria', total: 0, count: 0 },
        ],
      }),
    );

    expect(bars.map(({ share }) => share)).toEqual([60, 0]);
  });
});

describe('contagens e destinos', () => {
  it('flexiona compras e lançamentos', () => {
    expect(countLabel(1, 'EXPENSE')).toBe('1 compra');
    expect(countLabel(4, 'EXPENSE')).toBe('4 compras');
    expect(countLabel(1, 'INCOME')).toBe('1 lançamento');
    expect(entryCountLabel(6)).toBe('6 lançamentos');
  });

  it('mostra o valor médio e o último dia do destino', () => {
    const place = { description: 'Mercado', count: 4, total: 49860, lastDate: '2026-11-28' };

    expect(placeHint(place, 'EXPENSE')).toBe(`R$${NBSP}124,65 por compra · última em 28 nov`);
    expect(placeHint(place, 'INCOME')).toBe(`R$${NBSP}124,65 por lançamento · último em 28 nov`);
  });
});

describe('statementHref', () => {
  it('abre o extrato do mês atual filtrado pela categoria', () => {
    expect(statementHref('abc', '2026-11-15')).toBe('/transacoes?categoria=abc');
  });
});
