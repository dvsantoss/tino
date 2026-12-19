import {
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  monthPeriod,
  toCents,
  TRANSACTION_SEARCH_MAX_LENGTH,
  TRANSACTION_TYPES,
  type Period,
  type TransactionType,
} from '@repo/shared';

export type StatementFilters = {
  period: Period;
  search: string;
  accountIds: string[];
  categoryIds: string[];
  tagIds: string[];
  types: TransactionType[];
  // Centavos sem sinal
  minAmount: number | null;
  maxAmount: number | null;
  // Lote de importação; vem do "Ver no extrato", sem seção no modal Filtros
  importBatchId: string | null;
};

// Nomes na URL em pt-BR, como a rota: o usuário vê e compartilha
export const FILTER_PARAMS = {
  search: 'busca',
  from: 'de',
  to: 'ate',
  accounts: 'conta',
  categories: 'categoria',
  tags: 'tag',
  types: 'tipo',
  min: 'min',
  max: 'max',
  importBatch: 'importacao',
} as const;

// A transação aberta no detalhe; mora na URL ao lado dos filtros
export const DETAIL_PARAM = 'transacao';

const TYPE_SLUGS: Record<TransactionType, string> = {
  INCOME: 'receita',
  EXPENSE: 'despesa',
  TRANSFER: 'transferencia',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ReadableParams = { get: (name: string) => string | null };

export function defaultFilters(currentMonth: Period): StatementFilters {
  return {
    period: currentMonth,
    search: '',
    accountIds: [],
    categoryIds: [],
    tagIds: [],
    types: [],
    minAmount: null,
    maxAmount: null,
    importBatchId: null,
  };
}

// Os três tipos marcados filtram o mesmo que nenhum
export function normalizeTypes(types: TransactionType[]): TransactionType[] {
  const unique = TRANSACTION_TYPES.filter((type) => types.includes(type));
  return unique.length === TRANSACTION_TYPES.length ? [] : unique;
}

// Cada parâmetro inválido é ignorado sozinho: o resto do link continua valendo
export function parseStatementFilters(
  params: ReadableParams,
  currentMonth: Period,
): StatementFilters {
  const read = (name: string) => params.get(name)?.trim() ?? '';
  const [min, max] = [parseAmount(read(FILTER_PARAMS.min)), parseAmount(read(FILTER_PARAMS.max))];
  const isRangeValid = min === null || max === null || min <= max;

  return {
    period: parsePeriod(read(FILTER_PARAMS.from), read(FILTER_PARAMS.to)) ?? currentMonth,
    search: read(FILTER_PARAMS.search).slice(0, TRANSACTION_SEARCH_MAX_LENGTH),
    accountIds: parseIds(read(FILTER_PARAMS.accounts)),
    categoryIds: parseIds(read(FILTER_PARAMS.categories)),
    tagIds: parseIds(read(FILTER_PARAMS.tags)),
    types: normalizeTypes(
      splitList(read(FILTER_PARAMS.types)).flatMap((slug) => {
        const type = TRANSACTION_TYPES.find((candidate) => TYPE_SLUGS[candidate] === slug);
        return type ? [type] : [];
      }),
    ),
    minAmount: isRangeValid ? min : null,
    maxAmount: isRangeValid ? max : null,
    importBatchId: parseSingleId(read(FILTER_PARAMS.importBatch)),
  };
}

// Id malformado é ignorado como os filtros inválidos
export function parseDetailId(params: ReadableParams): string | null {
  const id = params.get(DETAIL_PARAM)?.trim() ?? '';
  return UUID.test(id) ? id : null;
}

function parsePeriod(from: string, to: string): Period | null {
  if (!isIsoDate(from) || !isIsoDate(to) || from > to) return null;
  return { start: from, end: to };
}

function splitList(text: string): string[] {
  return [...new Set(text.split(',').map((part) => part.trim()))].filter(Boolean);
}

function parseIds(text: string): string[] {
  return splitList(text).filter((id) => UUID.test(id));
}

function parseSingleId(text: string): string | null {
  return UUID.test(text) ? text : null;
}

function parseAmount(text: string): number | null {
  if (!text) return null;
  const cents = toCents(text);
  return cents !== null && cents >= 0 && cents <= MAX_TRANSACTION_AMOUNT ? cents : null;
}

// Centavos → reais que o toCents lê de volta: 5000 → "50", 5050 → "50.50"
function formatAmountParam(cents: number): string {
  const reais = Math.floor(cents / 100);
  const rest = cents % 100;
  return rest === 0 ? String(reais) : `${reais}.${String(rest).padStart(2, '0')}`;
}

// O padrão (mês atual, sem filtros) fica fora: a URL limpa é /transacoes
export function serializeStatementFilters(
  filters: StatementFilters,
  currentMonth: Period,
  detailId: string | null = null,
): string {
  const entries: [string, string][] = [];
  const add = (name: string, value: string) => {
    if (value) entries.push([name, value]);
  };

  add(FILTER_PARAMS.search, filters.search.trim());
  if (!isSamePeriod(filters.period, currentMonth)) {
    add(FILTER_PARAMS.from, filters.period.start);
    add(FILTER_PARAMS.to, filters.period.end);
  }
  add(FILTER_PARAMS.accounts, filters.accountIds.join(','));
  add(FILTER_PARAMS.categories, filters.categoryIds.join(','));
  add(FILTER_PARAMS.tags, filters.tagIds.join(','));
  add(FILTER_PARAMS.types, filters.types.map((type) => TYPE_SLUGS[type]).join(','));
  if (filters.minAmount !== null) add(FILTER_PARAMS.min, formatAmountParam(filters.minAmount));
  if (filters.maxAmount !== null) add(FILTER_PARAMS.max, formatAmountParam(filters.maxAmount));
  add(FILTER_PARAMS.importBatch, filters.importBatchId ?? '');
  add(DETAIL_PARAM, detailId ?? '');

  // A vírgula das listas fica legível; o resto é codificado
  return entries
    .map(
      ([name, value]) =>
        `${name}=${value
          .split(',')
          .map((part) => encodeURIComponent(part))
          .join(',')}`,
    )
    .join('&');
}

export function isSamePeriod(a: Period, b: Period): boolean {
  return a.start === b.start && a.end === b.end;
}

export function isFullMonth(period: Period): boolean {
  return isSamePeriod(period, monthPeriod(period.start));
}

// Algo além do período: busca, conta, categoria, tag, tipo ou valor
export function hasNarrowingFilters(filters: StatementFilters): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.accountIds.length > 0 ||
    filters.categoryIds.length > 0 ||
    filters.tagIds.length > 0 ||
    filters.types.length > 0 ||
    filters.minAmount !== null ||
    filters.maxAmount !== null ||
    filters.importBatchId !== null
  );
}

// Qualquer coisa diferente do padrão, inclusive outro período
export function hasActiveFilters(filters: StatementFilters, currentMonth: Period): boolean {
  return hasNarrowingFilters(filters) || !isSamePeriod(filters.period, currentMonth);
}

export type StatementQuery = {
  from: string;
  to: string;
  q?: string;
  accounts?: string;
  categories?: string;
  tags?: string;
  types?: string;
  min?: number;
  max?: number;
  importBatch?: string;
};

// Os nomes da API, em inglês; o que está vazio não vai
export function toStatementQuery(filters: StatementFilters): StatementQuery {
  const list = (values: string[]) => (values.length > 0 ? values.join(',') : undefined);
  return {
    from: filters.period.start,
    to: filters.period.end,
    q: filters.search.trim() || undefined,
    accounts: list(filters.accountIds),
    categories: list(filters.categoryIds),
    tags: list(filters.tagIds),
    types: list(filters.types),
    min: filters.minAmount ?? undefined,
    max: filters.maxAmount ?? undefined,
    importBatch: filters.importBatchId ?? undefined,
  };
}
