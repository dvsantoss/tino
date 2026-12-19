import { IMPORT_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { category } from '@/shared/testing/fixtures';

import type { RawImportRow } from './import-file';
import {
  applyBulkCategory,
  buildReviewRows,
  duplicateKey,
  editRow,
  importButtonLabel,
  leftOutConfirmTitle,
  leftOutLabel,
  leftOutReasons,
  reviewRows,
  rowsOfTab,
  rowsToCheck,
  selectedPayloadRows,
  summarizeReview,
  toggleRow,
  type ReviewedRow,
  type ReviewRow,
  type RowStatus,
} from './import-review';

const categories = [
  category({ id: 'food', name: 'Alimentação' }),
  category({ id: 'leisure', name: 'Lazer' }),
  category({ id: 'salary', name: 'Salário', type: 'INCOME' }),
];

function raw(line: number, change: Partial<RawImportRow> = {}): RawImportRow {
  return {
    line,
    date: '01/11/2026',
    amount: '-68,60',
    description: `Compra ${line}`,
    category: 'Alimentação',
    note: '',
    ...change,
  };
}

const context = { categories, accountName: 'Nubank', existingKeys: new Set<string>() };

function review(rows: ReviewRow[], existingKeys = new Set<string>()) {
  return reviewRows(rows, { ...context, existingKeys });
}

describe('reviewRows', () => {
  it('linha certa vem válida e marcada, com tipo, data e centavos', () => {
    const [row] = review(buildReviewRows([raw(2)], categories));

    expect(row).toMatchObject({
      status: 'valid',
      message: null,
      type: 'EXPENSE',
      cents: -6860,
      isoDate: '2026-11-01',
      categoryId: 'food',
      selectable: true,
      selected: true,
    });
  });

  it('erro vem desmarcado e não pode ser marcado; corrigido, volta marcado', () => {
    let rows = buildReviewRows([raw(2, { amount: '0' })], categories);
    rows = toggleRow(rows, 0, true);
    expect(review(rows)[0]).toMatchObject({
      status: 'error',
      message: IMPORT_MESSAGES.amountZero,
      selectable: false,
      selected: false,
    });

    rows = buildReviewRows([raw(2, { amount: '0' })], categories);
    rows = editRow(rows, 0, { amount: '-10,00' }, categories);
    expect(review(rows)[0]).toMatchObject({ status: 'valid', selected: true });
  });

  it('categoria ausente, desconhecida ou do tipo errado é aviso desmarcado até escolher uma', () => {
    const rows = buildReviewRows(
      [raw(2, { category: '' }), raw(3, { category: 'Pets' }), raw(4, { category: 'Salário' })],
      categories,
    );

    expect(review(rows).map((row) => [row.status, row.message, row.selectable])).toEqual([
      ['warning', IMPORT_MESSAGES.categoryRequired, false],
      ['warning', IMPORT_MESSAGES.categoryNotFound('Pets'), false],
      ['warning', IMPORT_MESSAGES.categoryWrongType('Salário', 'INCOME'), false],
    ]);

    const fixed = editRow(rows, 1, { categoryId: 'leisure' }, categories);
    expect(review(fixed)[1]).toMatchObject({ status: 'valid', selected: true });
  });

  it('trocar o sinal do valor procura a categoria do arquivo no novo tipo', () => {
    const rows = buildReviewRows([raw(2, { amount: 'abc', category: 'Salário' })], categories);
    const fixed = editRow(rows, 0, { amount: '5.000,00' }, categories);

    expect(review(fixed)[0]).toMatchObject({ status: 'valid', categoryId: 'salary' });
  });

  it('a categoria escolhida que deixa de servir pelo sinal vira aviso', () => {
    let rows = buildReviewRows([raw(2)], categories);
    rows = editRow(rows, 0, { categoryId: 'food' }, categories);
    rows = editRow(rows, 0, { amount: '68,60' }, categories);

    expect(review(rows)[0]).toMatchObject({
      status: 'warning',
      message: IMPORT_MESSAGES.categoryWrongType('Alimentação', 'EXPENSE'),
    });
  });

  it('igual a uma transação da conta ou a outra linha do arquivo vem como duplicada desmarcada', () => {
    const rows = buildReviewRows(
      [raw(2), raw(3, { description: '  COMPRA   2' }), raw(4)],
      categories,
    );
    const existing = new Set([duplicateKey('2026-11-01', -6860, 'Compra 4')]);

    expect(review(rows, existing).map((row) => [row.status, row.message, row.selected])).toEqual([
      ['valid', null, true],
      ['duplicate', IMPORT_MESSAGES.duplicateInFile(2), false],
      ['duplicate', IMPORT_MESSAGES.duplicateExisting('Nubank'), false],
    ]);

    const marked = toggleRow(rows, 2, true);
    expect(review(marked, existing)[2]).toMatchObject({ selectable: true, selected: true });
  });

  it('editar a descrição desfaz a duplicada', () => {
    const rows = buildReviewRows([raw(2), raw(3, { description: 'Compra 2' })], categories);
    const edited = editRow(rows, 1, { description: 'Outra' }, categories);

    expect(review(edited)[1]).toMatchObject({ status: 'valid', selected: true });
  });
});

describe('abas, totais e textos', () => {
  const rows = review(
    buildReviewRows(
      [
        raw(2),
        raw(3, { amount: '5.000,00', category: 'Salário' }),
        raw(4, { date: 'ontem' }),
        raw(5, { category: '' }),
        raw(6, { description: 'Compra 2' }),
      ],
      categories,
    ),
  );

  it('separa as abas com a contagem', () => {
    expect(rowsOfTab(rows, 'problems').map((row) => row.line)).toEqual([4, 5]);
    expect(rowsOfTab(rows, 'duplicates').map((row) => row.line)).toEqual([6]);
    expect(rowsOfTab(rows, 'all')).toHaveLength(5);
  });

  it('resume as linhas e soma entradas e saídas só das marcadas', () => {
    expect(summarizeReview(rows)).toEqual({
      total: 5,
      valid: 2,
      warnings: 1,
      errors: 1,
      duplicates: 1,
      selected: 2,
      income: 500000,
      expense: 6860,
      tabs: { all: 5, problems: 2, duplicates: 1 },
    });
  });

  it('o botão e o rodapé dizem quantas entram e quantas ficam de fora', () => {
    expect(importButtonLabel(0)).toBe('Nada para importar');
    expect(importButtonLabel(1)).toBe('Importar 1 transação');
    expect(importButtonLabel(32)).toBe('Importar 32 transações');
    expect(leftOutLabel(5, 5)).toBeNull();
    expect(leftOutLabel(5, 4)).toBe('1 linha ficará de fora');
    expect(leftOutLabel(5, 2)).toBe('3 linhas ficarão de fora');
  });

  it('monta as linhas marcadas para a API, com centavos e data ISO', () => {
    expect(selectedPayloadRows(rows)).toEqual([
      {
        line: 2,
        date: '2026-11-01',
        amount: -6860,
        description: 'Compra 2',
        categoryId: 'food',
        note: null,
      },
      {
        line: 3,
        date: '2026-11-01',
        amount: 500000,
        description: 'Compra 3',
        categoryId: 'salary',
        note: null,
      },
    ]);
  });

  it('confere na API só as chaves novas das linhas sem erro', () => {
    const checked = new Set([duplicateKey('2026-11-01', -6860, 'Compra 2')]);

    expect(rowsToCheck(rows, checked).map((row) => row.description)).toEqual([
      'Compra 3',
      'Compra 5',
    ]);
  });
});

describe('applyBulkCategory', () => {
  const base = buildReviewRows(
    [
      raw(2, { category: '' }),
      raw(3, { category: 'Pets' }),
      raw(4),
      raw(5, { amount: '100,00', category: '' }),
    ],
    categories,
  );

  it('preenche só as linhas do tipo com aviso de categoria', () => {
    const rows = applyBulkCategory(base, 'EXPENSE', 'leisure', categories);

    expect(rows.map((row) => [row.categoryId, row.categorySource])).toEqual([
      ['leisure', 'bulk'],
      ['leisure', 'bulk'],
      ['food', 'file'],
      [null, null],
    ]);
    expect(review(rows).map((row) => row.selected)).toEqual([true, true, true, false]);
  });

  it('as preenchidas acompanham a nova escolha até serem editadas, e limpar as devolve ao aviso', () => {
    let rows = applyBulkCategory(base, 'EXPENSE', 'leisure', categories);
    rows = editRow(rows, 1, { note: 'ração' }, categories);
    rows = applyBulkCategory(rows, 'EXPENSE', 'food', categories);

    expect(rows.slice(0, 2).map((row) => row.categoryId)).toEqual(['food', 'leisure']);

    rows = applyBulkCategory(rows, 'EXPENSE', null, categories);
    expect(rows.slice(0, 2).map((row) => [row.categoryId, row.categorySource])).toEqual([
      [null, null],
      ['leisure', 'manual'],
    ]);
    expect(review(rows)[0]).toMatchObject({ status: 'warning', selected: false });
  });

  it('preenche receitas com a categoria de receita', () => {
    const rows = applyBulkCategory(base, 'INCOME', 'salary', categories);
    expect(rows[3]).toMatchObject({ categoryId: 'salary', categorySource: 'bulk' });
  });

  describe('linhas de fora', () => {
    const row = (status: RowStatus, selected: boolean) => ({ status, selected }) as ReviewedRow;

    it('agrupa o motivo de cada linha não marcada, só os que existem', () => {
      expect(
        leftOutReasons([
          row('error', false),
          row('error', false),
          row('warning', false),
          row('duplicate', false),
          row('valid', false),
          row('valid', true),
          row('duplicate', true),
        ]),
      ).toBe('2 com erro, 1 com aviso, 1 possível duplicada e 1 desmarcada por você');
      expect(leftOutReasons([row('duplicate', false), row('duplicate', false)])).toBe(
        '2 possíveis duplicadas',
      );
      expect(leftOutReasons([row('error', false), row('valid', false), row('valid', false)])).toBe(
        '1 com erro e 2 desmarcadas por você',
      );
      expect(leftOutReasons([row('valid', true)])).toBe('');
    });

    it('título no singular e no plural', () => {
      expect(leftOutConfirmTitle(1)).toBe('1 linha vai ficar de fora');
      expect(leftOutConfirmTitle(7)).toBe('7 linhas vão ficar de fora');
    });
  });
});
