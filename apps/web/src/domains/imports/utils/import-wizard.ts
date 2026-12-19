import type { EntryType } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';

import type { ImportFileResult, ImportFileSummary, RawImportRow } from './import-file';
import {
  applyBulkCategory,
  buildReviewRows,
  editRow,
  toggleRow,
  type BulkCategories,
  type ReviewRow,
  type RowPatch,
} from './import-review';

export type WizardStep = 'file' | 'review' | 'result';

export type WizardState = {
  step: WizardStep;
  accountId: string | null;
  keepBalance: boolean;
  file: ImportFileSummary | null;
  rawRows: RawImportRow[];
  // Arquivo recusado na etapa 1, com o motivo
  fileError: { name: string; message: string } | null;
  rows: ReviewRow[];
  tags: string[];
  bulk: BulkCategories;
  // Alguma correção na etapa 2: sair pergunta antes de descartar
  dirty: boolean;
};

export type WizardAction =
  | { type: 'account'; accountId: string | null }
  | { type: 'keepBalance'; value: boolean }
  | { type: 'fileRead'; name: string; result: ImportFileResult }
  | { type: 'removeFile' }
  | { type: 'continue'; categories: Category[] }
  | { type: 'back' }
  | { type: 'edit'; index: number; patch: RowPatch; categories: Category[] }
  | { type: 'toggle'; indexes: number[]; checked: boolean }
  | { type: 'tags'; tags: string[] }
  | { type: 'bulk'; categoryType: EntryType; categoryId: string | null; categories: Category[] }
  | { type: 'submitted' }
  | { type: 'reviewAgain' }
  | { type: 'restart' }
  | { type: 'reset' };

const NO_BULK: BulkCategories = { EXPENSE: null, INCOME: null };

export function initialWizardState(accountId: string | null = null): WizardState {
  return {
    step: 'file',
    accountId,
    keepBalance: true,
    file: null,
    rawRows: [],
    fileError: null,
    rows: [],
    tags: [],
    bulk: NO_BULK,
    dirty: false,
  };
}

// Trocar o arquivo descarta as correções
const withoutReview = { rows: [], tags: [], bulk: NO_BULK, dirty: false };

export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'account':
      return { ...state, accountId: action.accountId };
    case 'keepBalance':
      return { ...state, keepBalance: action.value };
    case 'fileRead':
      return action.result.ok
        ? {
            ...state,
            ...withoutReview,
            file: action.result.file,
            rawRows: action.result.rows,
            fileError: null,
          }
        : {
            ...state,
            ...withoutReview,
            file: null,
            rawRows: [],
            fileError: { name: action.name, message: action.result.error },
          };
    case 'removeFile':
      return { ...state, ...withoutReview, file: null, rawRows: [], fileError: null };
    case 'continue':
      if (!state.accountId || !state.file) return state;
      return {
        ...state,
        ...withoutReview,
        step: 'review',
        rows: buildReviewRows(state.rawRows, action.categories),
      };
    case 'back':
      return { ...state, ...withoutReview, step: 'file' };
    case 'edit':
      return {
        ...state,
        rows: editRow(state.rows, action.index, action.patch, action.categories),
        dirty: true,
      };
    case 'toggle':
      return {
        ...state,
        rows: action.indexes.reduce(
          (rows, index) => toggleRow(rows, index, action.checked),
          state.rows,
        ),
        dirty: true,
      };
    case 'tags':
      return { ...state, tags: action.tags, dirty: true };
    case 'bulk':
      return {
        ...state,
        bulk: { ...state.bulk, [action.categoryType]: action.categoryId },
        rows: applyBulkCategory(
          state.rows,
          action.categoryType,
          action.categoryId,
          action.categories,
        ),
        dirty: true,
      };
    case 'submitted':
      return { ...state, step: 'result' };
    // Depois de uma falha: as linhas e as correções continuam lá
    case 'reviewAgain':
      return { ...state, step: 'review' };
    case 'restart':
      return initialWizardState(state.accountId);
    case 'reset':
      return initialWizardState();
  }
}

// O que falta para sair da etapa 1, na ordem dos campos
export function missingForContinue(state: WizardState): string | null {
  if (!state.accountId) return 'Escolha a conta para continuar';
  if (!state.file) return 'Escolha um arquivo .csv para continuar';
  return null;
}

export function needsDiscardConfirm(state: WizardState): boolean {
  return state.step === 'review' && state.dirty;
}
