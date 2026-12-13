import { describe, expect, it } from 'vitest';

import {
  groupPlaces,
  normalizeDescription,
  type PlaceTransaction,
} from '@modules/categories/categories.places.js';

function transaction(
  description: string,
  amount: number,
  date = '2026-11-10',
  createdAt = new Date('2026-11-10T12:00:00Z'),
): PlaceTransaction {
  return { description, amount, date, createdAt };
}

describe('normalizeDescription', () => {
  it('ignora maiúsculas, acentos e espaços sobrando', () => {
    expect(normalizeDescription('  Mércado   Central ')).toBe('mercado central');
    expect(normalizeDescription('AÇAÍ')).toBe('acai');
  });
});

describe('groupPlaces', () => {
  it('junta a mesma descrição escrita de formas diferentes', () => {
    const places = groupPlaces([
      transaction('Mercado', -10000, '2026-11-02'),
      transaction('mercado ', -5000, '2026-11-05'),
      transaction('Mércado', -2500, '2026-11-03'),
    ]);

    expect(places).toEqual([
      { description: 'mercado', count: 3, total: 17500, lastDate: '2026-11-05' },
    ]);
  });

  it('exibe o texto da transação mais recente, desempatando pela criação', () => {
    const places = groupPlaces([
      transaction('Padaria', -1000, '2026-11-08', new Date('2026-11-08T10:00:00Z')),
      transaction('PADARIA', -1000, '2026-11-08', new Date('2026-11-08T11:00:00Z')),
      transaction('padaria', -1000, '2026-11-01'),
    ]);

    expect(places[0]?.description).toBe('PADARIA');
  });

  it('soma o valor sem sinal, também em receita', () => {
    expect(groupPlaces([transaction('Salário', 500000)])[0]?.total).toBe(500000);
  });

  it('ordena por total, depois quantidade, depois nome', () => {
    const places = groupPlaces([
      transaction('Bar', -3000),
      transaction('Atacado', -3000),
      transaction('Cinema', -1500),
      transaction('Cinema', -1500),
      transaction('Livro', -9000),
    ]);

    expect(places.map(({ description }) => description)).toEqual([
      'Livro',
      'Cinema',
      'Atacado',
      'Bar',
    ]);
  });

  it('devolve no máximo 5 destinos', () => {
    const places = groupPlaces(
      ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name, index) => transaction(name, -(index + 1))),
    );

    expect(places).toHaveLength(5);
    expect(places.map(({ description }) => description)).toEqual(['G', 'F', 'E', 'D', 'C']);
  });

  it('devolve lista vazia sem transações', () => {
    expect(groupPlaces([])).toEqual([]);
  });
});
