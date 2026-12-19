import { IMPORT_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { category } from '@/shared/testing/fixtures';

import type { ImportFileResult } from './import-file';
import {
  initialWizardState,
  missingForContinue,
  needsDiscardConfirm,
  wizardReducer,
  type WizardAction,
  type WizardState,
} from './import-wizard';

const categories = [category({ id: 'food', name: 'Alimentação' })];

const loaded: ImportFileResult = {
  ok: true,
  file: { name: 'nov.csv', size: 100, rowCount: 1, separator: ';' },
  rows: [
    {
      line: 2,
      date: '01/11/2026',
      amount: '-10',
      description: 'Pão',
      category: 'Alimentação',
      note: '',
    },
  ],
};

function run(...actions: WizardAction[]): WizardState {
  return actions.reduce(wizardReducer, initialWizardState());
}

describe('wizardReducer', () => {
  it('pede conta e arquivo antes de continuar', () => {
    expect(missingForContinue(run())).toBe('Escolha a conta para continuar');
    expect(missingForContinue(run({ type: 'account', accountId: 'a' }))).toBe(
      'Escolha um arquivo .csv para continuar',
    );
    const ready = run(
      { type: 'account', accountId: 'a' },
      { type: 'fileRead', name: 'nov.csv', result: loaded },
    );
    expect(missingForContinue(ready)).toBeNull();
    expect(run({ type: 'continue', categories }).step).toBe('file');
  });

  it('arquivo com erro guarda o motivo, e remover limpa', () => {
    const failed = run({
      type: 'fileRead',
      name: 'vazio.csv',
      result: { ok: false, error: IMPORT_MESSAGES.fileEmpty },
    });
    expect(failed).toMatchObject({
      file: null,
      fileError: { name: 'vazio.csv', message: IMPORT_MESSAGES.fileEmpty },
    });
    expect(wizardReducer(failed, { type: 'removeFile' }).fileError).toBeNull();
  });

  it('continuar monta as linhas; corrigir marca alteração pendente', () => {
    const review = run(
      { type: 'account', accountId: 'a' },
      { type: 'fileRead', name: 'nov.csv', result: loaded },
      { type: 'continue', categories },
    );
    expect(review).toMatchObject({ step: 'review', dirty: false });
    expect(review.rows[0]).toMatchObject({ categoryId: 'food' });
    expect(needsDiscardConfirm(review)).toBe(false);

    const edited = wizardReducer(review, {
      type: 'edit',
      index: 0,
      patch: { description: 'Padaria' },
      categories,
    });
    expect(needsDiscardConfirm(edited)).toBe(true);
  });

  it('voltar mantém conta e arquivo e descarta as correções', () => {
    const back = run(
      { type: 'account', accountId: 'a' },
      { type: 'fileRead', name: 'nov.csv', result: loaded },
      { type: 'continue', categories },
      { type: 'tags', tags: ['casa'] },
      { type: 'back' },
    );
    expect(back).toMatchObject({ step: 'file', accountId: 'a', rows: [], tags: [], dirty: false });
    expect(back.file?.name).toBe('nov.csv');
  });

  it('a categoria em lote preenche as linhas e é lembrada', () => {
    const state = run(
      { type: 'account', accountId: 'a' },
      {
        type: 'fileRead',
        name: 'nov.csv',
        result: { ...loaded, rows: [{ ...loaded.rows[0]!, category: '' }] },
      },
      { type: 'continue', categories },
      { type: 'bulk', categoryType: 'EXPENSE', categoryId: 'food', categories },
    );
    expect(state.bulk).toEqual({ EXPENSE: 'food', INCOME: null });
    expect(state.rows[0]).toMatchObject({ categoryId: 'food', categorySource: 'bulk' });
  });

  it('recomeçar volta à etapa 1 mantendo só a conta', () => {
    const state = run(
      { type: 'account', accountId: 'a' },
      { type: 'keepBalance', value: false },
      { type: 'fileRead', name: 'nov.csv', result: loaded },
      { type: 'continue', categories },
      { type: 'submitted' },
      { type: 'restart' },
    );
    expect(state).toEqual(initialWizardState('a'));
    expect(wizardReducer(state, { type: 'reset' })).toEqual(initialWizardState());
  });

  it('depois de uma falha, volta à conferência com as correções', () => {
    const state = run(
      { type: 'account', accountId: 'a' },
      { type: 'fileRead', name: 'nov.csv', result: loaded },
      { type: 'continue', categories },
      { type: 'edit', index: 0, patch: { description: 'Padaria' }, categories },
      { type: 'submitted' },
      { type: 'reviewAgain' },
    );
    expect(state).toMatchObject({ step: 'review', dirty: true });
    expect(state.rows[0]?.description).toBe('Padaria');
  });
});
