import { foldText, IMPORT_MAX_FILE_BYTES, IMPORT_MAX_ROWS, IMPORT_MESSAGES } from '@repo/shared';

import { decodeCsv } from './csv-decode';
import { parseCsv, type CsvSeparator } from './csv-parse';

export type ImportColumn = 'date' | 'amount' | 'description' | 'category' | 'note';

// Os nomes do layout, comparados sem acento nem maiúscula ("Descrição" = "descricao")
const COLUMN_NAMES: Record<string, ImportColumn> = {
  data: 'date',
  valor: 'amount',
  descricao: 'description',
  categoria: 'category',
  nota: 'note',
};

const REQUIRED: { column: ImportColumn; name: string }[] = [
  { column: 'date', name: 'data' },
  { column: 'amount', name: 'valor' },
  { column: 'description', name: 'descricao' },
];

export type RawImportRow = { line: number } & Record<ImportColumn, string>;

export type ImportFileSummary = {
  name: string;
  size: number;
  rowCount: number;
  separator: CsvSeparator;
};

export type ImportFileResult =
  { ok: true; file: ImportFileSummary; rows: RawImportRow[] } | { ok: false; error: string };

export function isAcceptedFile(name: string, size: number): boolean {
  return name.toLowerCase().endsWith('.csv') && size <= IMPORT_MAX_FILE_BYTES;
}

// Colunas em qualquer ordem; as desconhecidas ficam de fora
export function parseImportFile(name: string, bytes: Uint8Array): ImportFileResult {
  if (!isAcceptedFile(name, bytes.length)) return { ok: false, error: IMPORT_MESSAGES.fileInvalid };

  const { separator, records } = parseCsv(decodeCsv(bytes));
  const [header, ...data] = records;
  if (!header || data.length === 0) return { ok: false, error: IMPORT_MESSAGES.fileEmpty };

  const indexes = new Map<ImportColumn, number>();
  header.fields.forEach((title, index) => {
    const column = COLUMN_NAMES[foldText(title)];
    if (column && !indexes.has(column)) indexes.set(column, index);
  });
  const missing = REQUIRED.filter(({ column }) => !indexes.has(column)).map(({ name }) => name);
  if (missing.length > 0) return { ok: false, error: IMPORT_MESSAGES.missingColumns(missing) };
  if (data.length > IMPORT_MAX_ROWS) return { ok: false, error: IMPORT_MESSAGES.fileTooManyRows };

  const read = (fields: string[], column: ImportColumn) => {
    const index = indexes.get(column);
    return index === undefined ? '' : (fields[index] ?? '').trim();
  };
  const rows = data.map(({ line, fields }) => ({
    line,
    date: read(fields, 'date'),
    amount: read(fields, 'amount'),
    description: read(fields, 'description'),
    category: read(fields, 'category'),
    note: read(fields, 'note'),
  }));

  return { ok: true, file: { name, size: bytes.length, rowCount: rows.length, separator }, rows };
}

// Confere extensão e tamanho antes de ler, para não carregar um arquivo enorme à toa
export async function readImportFile(file: File): Promise<ImportFileResult> {
  if (!isAcceptedFile(file.name, file.size))
    return { ok: false, error: IMPORT_MESSAGES.fileInvalid };
  if (file.size === 0) return { ok: false, error: IMPORT_MESSAGES.fileEmpty };
  try {
    return parseImportFile(file.name, new Uint8Array(await file.arrayBuffer()));
  } catch {
    return { ok: false, error: IMPORT_MESSAGES.fileUnreadable };
  }
}

// "48 KB" no cartão do arquivo; abaixo de 1 KB, em bytes
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.ceil(bytes / 1024)} KB`;
}
