import { foldText, IMPORT_MESSAGES, type EntryType, type IsoDate } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';
import { categoryLabel } from '@/domains/transactions/utils/category-options';

import { matchCategory } from './category-match';
import type { RawImportRow } from './import-file';
import { parseImportAmount, parseImportDate, rowFieldError } from './import-rows';

// file: veio do arquivo · bulk: do campo "Categoria para as linhas sem categoria" · manual: escolhida na linha
export type CategorySource = 'file' | 'bulk' | 'manual';

export type ReviewRow = {
  line: number;
  date: string;
  amount: string;
  description: string;
  note: string;
  // Como veio na coluna categoria
  categoryText: string;
  categoryId: string | null;
  categorySource: CategorySource | null;
  // Aviso da categoria do arquivo que não foi reconhecida
  categoryWarning: string | null;
  // Escolha do usuário; sem escolha, só a válida vem marcada
  checked: boolean | null;
};

export type RowStatus = 'error' | 'warning' | 'duplicate' | 'valid';

export type ReviewedRow = ReviewRow & {
  index: number;
  status: RowStatus;
  message: string | null;
  type: EntryType | null;
  cents: number | null;
  isoDate: IsoDate | null;
  selectable: boolean;
  selected: boolean;
};

export type ReviewContext = {
  categories: Category[];
  accountName: string;
  // Chaves (duplicateKey) iguais a transações já gravadas na conta, vindas da API
  existingKeys: ReadonlySet<string>;
};

export type BulkCategories = Record<EntryType, string | null>;

function typeOf(cents: number | null): EntryType | null {
  if (cents === null || cents === 0) return null;
  return cents < 0 ? 'EXPENSE' : 'INCOME';
}

// A mesma chave da API: data, valor com sinal e descrição sem acento, maiúscula ou espaços extras
export function duplicateKey(date: IsoDate, cents: number, description: string): string {
  return `${date}|${cents}|${foldText(description)}`;
}

// Sem tipo (valor inválido), a categoria do arquivo é reconhecida quando o valor for corrigido
function fileCategory(text: string, amount: string, categories: Category[]) {
  const type = typeOf(parseImportAmount(amount));
  const match = type ? matchCategory(text, type, categories) : { categoryId: null, warning: null };
  return {
    categoryId: match.categoryId,
    categorySource: match.categoryId ? ('file' as const) : null,
    categoryWarning: match.warning,
  };
}

export function buildReviewRows(raw: RawImportRow[], categories: Category[]): ReviewRow[] {
  return raw.map((row) => ({
    line: row.line,
    date: row.date,
    amount: row.amount,
    description: row.description,
    note: row.note,
    categoryText: row.category,
    ...fileCategory(row.category, row.amount, categories),
    checked: null,
  }));
}

function categoryProblem(row: ReviewRow, type: EntryType, categories: Category[]): string | null {
  if (row.categoryId === null) return row.categoryWarning ?? IMPORT_MESSAGES.categoryRequired;
  const selected = categories.find((category) => category.id === row.categoryId);
  if (!selected) return IMPORT_MESSAGES.categoryRequired;
  if (selected.type !== type) {
    return IMPORT_MESSAGES.categoryWrongType(categoryLabel(categories, selected.id), selected.type);
  }
  return null;
}

// Status de cada linha: erro › aviso (categoria) › possível duplicada › válida
export function reviewRows(rows: ReviewRow[], context: ReviewContext): ReviewedRow[] {
  const firstLineByKey = new Map<string, number>();

  return rows.map((row, index) => {
    const cents = parseImportAmount(row.amount);
    const isoDate = parseImportDate(row.date);
    const type = typeOf(cents);
    const fieldError = rowFieldError(row);

    let status: RowStatus = 'valid';
    let message: string | null = null;
    if (fieldError) {
      status = 'error';
      message = fieldError;
    } else {
      const key = duplicateKey(isoDate!, cents!, row.description);
      const firstLine = firstLineByKey.get(key);
      if (firstLine === undefined) firstLineByKey.set(key, row.line);

      const problem = categoryProblem(row, type!, context.categories);
      if (problem) {
        status = 'warning';
        message = problem;
      } else if (context.existingKeys.has(key)) {
        status = 'duplicate';
        message = IMPORT_MESSAGES.duplicateExisting(context.accountName);
      } else if (firstLine !== undefined) {
        status = 'duplicate';
        message = IMPORT_MESSAGES.duplicateInFile(firstLine);
      }
    }

    const selectable = status === 'valid' || status === 'duplicate';
    const selected = selectable && (row.checked ?? status === 'valid');
    return { ...row, index, status, message, type, cents, isoDate, selectable, selected };
  });
}

export type ReviewTab = 'all' | 'problems' | 'duplicates';

export function rowsOfTab(rows: ReviewedRow[], tab: ReviewTab): ReviewedRow[] {
  if (tab === 'problems')
    return rows.filter((row) => row.status === 'error' || row.status === 'warning');
  if (tab === 'duplicates') return rows.filter((row) => row.status === 'duplicate');
  return rows;
}

export type ReviewSummary = {
  total: number;
  valid: number;
  warnings: number;
  errors: number;
  duplicates: number;
  selected: number;
  // Das marcadas, em centavos sem sinal
  income: number;
  expense: number;
  tabs: Record<ReviewTab, number>;
};

export function summarizeReview(rows: ReviewedRow[]): ReviewSummary {
  const count = (status: RowStatus) => rows.filter((row) => row.status === status).length;
  const selected = rows.filter((row) => row.selected);
  const warnings = count('warning');
  const errors = count('error');
  const duplicates = count('duplicate');

  return {
    total: rows.length,
    valid: count('valid'),
    warnings,
    errors,
    duplicates,
    selected: selected.length,
    income: selected.reduce((sum, row) => sum + Math.max(row.cents ?? 0, 0), 0),
    expense: selected.reduce((sum, row) => sum + Math.max(-(row.cents ?? 0), 0), 0),
    tabs: { all: rows.length, problems: warnings + errors, duplicates },
  };
}

export function importButtonLabel(selected: number): string {
  if (selected === 0) return 'Nada para importar';
  return `Importar ${selected} ${selected === 1 ? 'transação' : 'transações'}`;
}

export function leftOutLabel(total: number, selected: number): string | null {
  const left = total - selected;
  if (left === 0) return null;
  return left === 1 ? '1 linha ficará de fora' : `${left} linhas ficarão de fora`;
}

// Por que cada linha não marcada fica de fora: "4 com erro, 2 com aviso e 1 desmarcada por você"
export function leftOutReasons(rows: ReviewedRow[]): string {
  const left = rows.filter((row) => !row.selected);
  const count = (status: RowStatus) => left.filter((row) => row.status === status).length;
  const parts = [
    [count('error'), 'com erro', 'com erro'],
    [count('warning'), 'com aviso', 'com aviso'],
    [count('duplicate'), 'possível duplicada', 'possíveis duplicadas'],
    [count('valid'), 'desmarcada por você', 'desmarcadas por você'],
  ] as const;
  const items = parts.flatMap(([n, one, many]) =>
    n === 0 ? [] : [`${n} ${n === 1 ? one : many}`],
  );
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items.at(-1)}` : (items[0] ?? '');
}

export function leftOutConfirmTitle(left: number): string {
  return left === 1 ? '1 linha vai ficar de fora' : `${left} linhas vão ficar de fora`;
}

export type RowPatch = Partial<
  Pick<ReviewRow, 'date' | 'amount' | 'description' | 'note' | 'categoryId'>
>;

// Editar a linha a tira do campo de categoria em lote: daí em diante, a escolha é dela
export function editRow(
  rows: ReviewRow[],
  index: number,
  patch: RowPatch,
  categories: Category[],
): ReviewRow[] {
  return rows.map((row, position) => {
    if (position !== index) return row;
    const edited = { ...row, ...patch };

    if ('categoryId' in patch) {
      return {
        ...edited,
        categorySource: patch.categoryId ? 'manual' : null,
        categoryWarning: null,
      };
    }
    if (row.categorySource === 'bulk') return { ...edited, categorySource: 'manual' };
    // O sinal decide o tipo: a categoria do arquivo é procurada de novo no tipo novo
    if ('amount' in patch && row.categorySource !== 'manual') {
      return { ...edited, ...fileCategory(row.categoryText, edited.amount, categories) };
    }
    return edited;
  });
}

export function toggleRow(rows: ReviewRow[], index: number, checked: boolean): ReviewRow[] {
  return rows.map((row, position) => (position === index ? { ...row, checked } : row));
}

// Preenche as linhas do tipo com aviso de categoria e acompanha as que já preencheu; null as devolve ao aviso
export function applyBulkCategory(
  rows: ReviewRow[],
  type: EntryType,
  categoryId: string | null,
  categories: Category[],
): ReviewRow[] {
  return rows.map((row) => {
    const rowType = typeOf(parseImportAmount(row.amount));
    if (rowType !== type || row.categorySource === 'manual') return row;
    if (row.categorySource === 'bulk') {
      return categoryId === null
        ? { ...row, categoryId: null, categorySource: null }
        : { ...row, categoryId };
    }
    if (categoryId === null || categoryProblem(row, type, categories) === null) return row;
    return { ...row, categoryId, categorySource: 'bulk' };
  });
}

export type DuplicateCheckRow = { key: string; date: IsoDate; amount: number; description: string };

// Linhas sem erro de campo cuja chave a API ainda não conferiu
export function rowsToCheck(
  rows: ReviewedRow[],
  checkedKeys: ReadonlySet<string>,
): DuplicateCheckRow[] {
  const seen = new Set<string>();
  return rows.flatMap((row) => {
    if (row.status === 'error' || row.isoDate === null || row.cents === null) return [];
    const key = duplicateKey(row.isoDate, row.cents, row.description);
    if (checkedKeys.has(key) || seen.has(key)) return [];
    seen.add(key);
    return [{ key, date: row.isoDate, amount: row.cents, description: row.description.trim() }];
  });
}

export type ImportPayloadRow = {
  line: number;
  date: IsoDate;
  amount: number;
  description: string;
  categoryId: string;
  note: string | null;
};

export function selectedPayloadRows(rows: ReviewedRow[]): ImportPayloadRow[] {
  return rows
    .filter((row) => row.selected)
    .map((row) => ({
      line: row.line,
      date: row.isoDate!,
      amount: row.cents!,
      description: row.description.trim(),
      categoryId: row.categoryId!,
      note: row.note.trim() || null,
    }));
}
