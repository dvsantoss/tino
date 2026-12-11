import { describe, expect, it } from 'vitest';

import {
  buildCopyTiles,
  copyGridMonths,
  copySummary,
  effectiveMonths,
  monthCountLabel,
  selectFirst,
  shortMonthLabel,
  toggleMonth,
} from '@/domains/budgets/utils/copy-selection';

const NBSP = '\u00A0';
const MONTHS = copyGridMonths('2026-12');
const SUMMARIES = [
  { month: '2026-12', total: 430000, categoryCount: 6 },
  { month: '2027-01', total: 445050, categoryCount: 6 },
];

describe('grade da cópia', () => {
  it('vai do mês da tela aos 11 seguintes, virando o ano', () => {
    expect(MONTHS).toHaveLength(12);
    expect(MONTHS[0]).toBe('2026-12');
    expect(MONTHS[1]).toBe('2027-01');
    expect(MONTHS[11]).toBe('2027-11');
  });

  it('mostra o estado de cada mês sem seleção', () => {
    const tiles = buildCopyTiles(MONTHS, SUMMARIES, new Set(), false);

    expect(tiles[0]).toMatchObject({ status: 'has', statusLabel: `já tem · R$${NBSP}4.300` });
    expect(tiles[1]!.statusLabel).toBe(`já tem · R$${NBSP}4.450,50`);
    expect(tiles[2]).toMatchObject({ status: 'empty', statusLabel: 'sem orçamento' });
  });

  it('sem substituir, mantém os meses com orçamento e só conta os vazios', () => {
    const tiles = buildCopyTiles(MONTHS, SUMMARIES, selectFirst(MONTHS, 3), false);

    expect(tiles.slice(0, 3).map((tile) => tile.statusLabel)).toEqual([
      'mantém o atual',
      'mantém o atual',
      'vai receber',
    ]);
    expect(effectiveMonths(tiles)).toEqual(['2027-02']);
    expect(copySummary(tiles, false)).toBe('3 meses selecionados · 2 já têm e serão mantidos');
  });

  it('substituindo, conta todos os selecionados', () => {
    const tiles = buildCopyTiles(MONTHS, SUMMARIES, selectFirst(MONTHS, 2), true);

    expect(tiles[0]!.statusLabel).toBe('vai substituir');
    expect(effectiveMonths(tiles)).toEqual(['2026-12', '2027-01']);
    expect(copySummary(tiles, true)).toBe('2 meses selecionados · 2 serão substituídos');
  });

  it('resume nenhum e um mês', () => {
    expect(copySummary(buildCopyTiles(MONTHS, [], new Set(), false), false)).toBe(
      'Nenhum mês selecionado',
    );
    const one = buildCopyTiles(MONTHS, SUMMARIES, new Set(['2026-12']), false);
    expect(copySummary(one, false)).toBe('1 mês selecionado · 1 já tem e será mantido');
    expect(effectiveMonths(one)).toEqual([]);
  });

  it('marca e desmarca um mês sem mudar o conjunto original', () => {
    const selected = new Set(['2026-12']);
    expect([...toggleMonth(selected, '2027-01')]).toEqual(['2026-12', '2027-01']);
    expect([...toggleMonth(selected, '2026-12')]).toEqual([]);
    expect([...selected]).toEqual(['2026-12']);
  });

  it('escreve os rótulos curtos', () => {
    expect(shortMonthLabel('2026-12')).toBe('DEZ/26');
    expect(monthCountLabel(1)).toBe('1 mês');
    expect(monthCountLabel(3)).toBe('3 meses');
  });
});
