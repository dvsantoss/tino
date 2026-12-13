import { CATEGORY_COLORS } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import type { DashboardFlow, FlowItem } from '@/domains/dashboard/services/dashboard';
import { buildMoneyFlow, flowTooltip, groupLabel } from '@/domains/dashboard/utils/money-flow';

const items = (rows: [string, number][]): FlowItem[] =>
  rows.map(([name, amount]) => ({ id: name, name, color: `#${name.length}00000`, amount }));

// Exemplo do artboard (novembro 2026), fora de ordem de propósito
const ARTBOARD_EXPENSES = items([
  ['Assinaturas', 18600],
  ['Moradia', 165000],
  ['Outros', 26000],
  ['Alimentação', 102040],
  ['Lazer', 41200],
  ['Transporte', 48600],
  ['Saúde', 29800],
]);
const ARTBOARD_INCOME = items([
  ['Salário', 580000],
  ['Freelas', 105000],
]);

function flow(overrides: Partial<DashboardFlow> = {}): DashboardFlow {
  return {
    month: '2026-11',
    income: ARTBOARD_INCOME,
    expenses: ARTBOARD_EXPENSES,
    subcategoryExpenses: [],
    ...overrides,
  };
}

const labels = (nodes: { label: string }[]) => nodes.map((node) => node.label);

describe('buildMoneyFlow', () => {
  it('monta o exemplo do artboard com 4 categorias, o grupo e o que sobrou', () => {
    const result = buildMoneyFlow(flow(), 'categories')!;

    expect(labels(result.sources)).toEqual(['Salário', 'Freelas']);
    expect(labels(result.destinations)).toEqual([
      'Moradia',
      'Alimentação',
      'Transporte',
      'Lazer',
      'Saúde, outros e assinaturas',
      'Sobrou',
    ]);
    expect(result.destinations.map((node) => node.amount)).toEqual([
      165000, 102040, 48600, 41200, 74400, 253760,
    ]);
    expect(result).toMatchObject({ total: 685000, income: 685000, expense: 431240 });
  });

  it('pinta categoria com a cor dela, grupo em cinza e fontes e "Sobrou" com token', () => {
    const { sources, destinations } = buildMoneyFlow(flow(), 'categories')!;

    expect(destinations[0]).toMatchObject({ kind: 'category', color: '#700000' });
    expect(destinations[4]).toMatchObject({ kind: 'group', color: CATEGORY_COLORS.other });
    expect(destinations[5]).toMatchObject({ kind: 'leftover', color: null });
    expect(sources.every((node) => node.color === null)).toBe(true);
  });

  it('mostra até 5 categorias sem agrupar', () => {
    const { destinations } = buildMoneyFlow(
      flow({ expenses: ARTBOARD_EXPENSES.slice(0, 5) }),
      'categories',
    )!;

    expect(destinations.map((node) => node.kind)).toEqual([
      'category',
      'category',
      'category',
      'category',
      'category',
      'leftover',
    ]);
  });

  it('com mais de 3 no grupo, usa "Outras N categorias"', () => {
    const many = [
      ...ARTBOARD_EXPENSES,
      ...items([
        ['Pets', 1000],
        ['Viagem', 500],
      ]),
    ];

    const { destinations } = buildMoneyFlow(flow({ expenses: many }), 'categories')!;

    expect(destinations[4]).toMatchObject({ label: 'Outras 5 categorias', amount: 75900 });
  });

  it('com 4 fontes ou mais, junta as menores em "Outras receitas"', () => {
    const income = items([
      ['Salário', 500000],
      ['Freelas', 100000],
      ['Aluguel', 50000],
      ['Juros', 1000],
    ]);

    const { sources } = buildMoneyFlow(flow({ income }), 'categories')!;

    expect(labels(sources)).toEqual(['Salário', 'Freelas', 'Outras receitas']);
    expect(sources[2]!.amount).toBe(51000);
  });

  it('com despesas maiores que as receitas, completa com "Do saldo" e não tem "Sobrou"', () => {
    const result = buildMoneyFlow(flow({ income: items([['Salário', 400000]]) }), 'categories')!;

    expect(labels(result.sources)).toEqual(['Salário', 'Do saldo']);
    expect(result.sources[1]).toMatchObject({
      kind: 'from-balance',
      amount: 31240,
      color: CATEGORY_COLORS.other,
    });
    expect(labels(result.destinations)).not.toContain('Sobrou');
    expect(result.total).toBe(431240);
  });

  it('com receitas e despesas iguais, não tem "Sobrou" nem "Do saldo"', () => {
    const result = buildMoneyFlow(
      flow({ income: items([['Salário', 1000]]), expenses: items([['Moradia', 1000]]) }),
      'categories',
    )!;

    expect(labels(result.sources)).toEqual(['Salário']);
    expect(labels(result.destinations)).toEqual(['Moradia']);
  });

  it('só com receitas, tudo vai para "Sobrou"', () => {
    const result = buildMoneyFlow(flow({ expenses: [] }), 'categories')!;

    expect(result.destinations).toEqual([
      {
        id: 'leftover',
        kind: 'leftover',
        label: 'Sobrou',
        amount: 685000,
        color: null,
        categoryIds: [],
      },
    ]);
  });

  it('só com despesas, tudo vem de "Do saldo"', () => {
    const result = buildMoneyFlow(flow({ income: [] }), 'categories')!;

    expect(labels(result.sources)).toEqual(['Do saldo']);
    expect(result.sources[0]!.amount).toBe(431240);
  });

  it('sem receita nem despesa, devolve null', () => {
    expect(buildMoneyFlow(flow({ income: [], expenses: [] }), 'categories')).toBeNull();
  });

  it('em subcategorias, usa a lista de subcategorias e "Outras N subcategorias"', () => {
    const subcategoryExpenses = items([
      ['Aluguel', 150000],
      ['Mercado', 60000],
      ['Delivery', 30000],
      ['Moradia', 15000],
      ['Farmácia', 9000],
      ['Cinema', 8000],
      ['Ônibus', 7000],
      ['Streaming', 6000],
    ]);

    const { destinations } = buildMoneyFlow(flow({ subcategoryExpenses }), 'subcategories')!;

    expect(labels(destinations)).toEqual([
      'Aluguel',
      'Mercado',
      'Delivery',
      'Moradia',
      'Outras 4 subcategorias',
      'Sobrou',
    ]);
  });

  it('ordena do maior para o menor, com empate por nome', () => {
    const expenses = items([
      ['Moradia', 1000],
      ['Alimentação', 1000],
      ['Lazer', 2000],
    ]);

    const { destinations } = buildMoneyFlow(flow({ expenses }), 'categories')!;

    expect(labels(destinations).slice(0, 3)).toEqual(['Lazer', 'Alimentação', 'Moradia']);
  });
});

describe('groupLabel', () => {
  it('junta até 3 nomes, com a inicial minúscula depois do primeiro', () => {
    expect(groupLabel(['Saúde'], 'categorias')).toBe('Saúde');
    expect(groupLabel(['Saúde', 'Outros'], 'categorias')).toBe('Saúde e outros');
    expect(groupLabel(['Saúde', 'Outros', 'Assinaturas'], 'categorias')).toBe(
      'Saúde, outros e assinaturas',
    );
  });

  it('acima de 3, conta os itens', () => {
    expect(groupLabel(['A', 'B', 'C', 'D'], 'subcategorias')).toBe('Outras 4 subcategorias');
  });
});

describe('categoryIds e flowTooltip', () => {
  it('categoria filtra por ela, grupo pelas do grupo e "Sobrou" por nenhuma', () => {
    const { sources, destinations } = buildMoneyFlow(flow(), 'categories')!;

    expect(destinations[0]!.categoryIds).toEqual(['Moradia']);
    expect(destinations[4]!.categoryIds).toEqual(['Saúde', 'Outros', 'Assinaturas']);
    expect(destinations[5]!.categoryIds).toEqual([]);
    expect(sources[0]!.categoryIds).toEqual(['Salário']);
  });

  it('mostra nome, valor com centavos e a parte das entradas; no meio, o total', () => {
    const { destinations } = buildMoneyFlow(flow(), 'categories')!;

    expect(flowTooltip(destinations[0]!, 685000)).toBe(
      'Moradia · R$\u00a01.650,00 · 24,1% das entradas',
    );
    expect(flowTooltip(null, 685000)).toBe('Entradas · R$\u00a06.850,00');
  });
});
