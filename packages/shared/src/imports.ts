import { MAX_INITIAL_BALANCE } from './accounts.ts';
import { formatBRL } from './money.ts';
import {
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_NOTE_MAX_LENGTH,
  type EntryType,
} from './transactions.ts';

// 1 MB
export const IMPORT_MAX_FILE_BYTES = 1_048_576;

// Linhas de dados, sem contar o cabeçalho
export const IMPORT_MAX_ROWS = 1000;

export const IMPORT_FILE_NAME_MAX_LENGTH = 255;

// "1.000"
const ROWS_LABEL = String(IMPORT_MAX_ROWS).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const TYPE_LABEL: Record<EntryType, string> = { EXPENSE: 'despesa', INCOME: 'receita' };

// Textos iguais na tela e na API
export const IMPORT_MESSAGES = {
  fileInvalid: 'O arquivo precisa ser .csv e ter até 1 MB.',
  fileTooManyRows: `O arquivo tem mais de ${ROWS_LABEL} linhas. Divida em partes.`,
  fileEmpty: 'O arquivo está vazio.',
  fileUnreadable: 'Não foi possível ler o arquivo.',
  missingColumns: (names: string[]) =>
    names.length === 1
      ? `Falta a coluna obrigatória: ${names[0] ?? ''}.`
      : `Faltam as colunas obrigatórias: ${names.join(', ')}.`,
  rulesCopied: 'Regras copiadas',
  rulesCopyFailed: 'Não foi possível copiar as regras',
  categoryRequired: 'Escolha uma categoria',
  dateInvalid: 'Data inválida',
  descriptionRequired: 'Descrição vazia',
  descriptionTooLong: `Descrição com mais de ${TRANSACTION_DESCRIPTION_MAX_LENGTH} caracteres`,
  amountInvalid: 'Valor inválido',
  amountZero: 'Valor zerado',
  amountTooLarge: 'Valor acima do máximo',
  noteTooLong: `Nota com mais de ${TRANSACTION_NOTE_MAX_LENGTH} caracteres`,
  categoryNotFound: (name: string) => `Categoria “${name}” não existe`,
  categoryWrongType: (name: string, categoryType: EntryType) =>
    `Categoria “${name}” é de ${TYPE_LABEL[categoryType]}`,
  duplicateExisting: (accountName: string) =>
    `Já existe em ${accountName}: mesma data, valor e descrição`,
  duplicateInFile: (line: number) => `Repetida na linha ${line} do arquivo`,
  rowError: (line: number, message: string) => `Linha ${line}: ${message}`,
  lineInvalid: 'Número da linha inválido',
  rowsRequired: 'Marque ao menos uma transação para importar.',
  rowsTooMany: `Importe até ${ROWS_LABEL} transações por vez.`,
  fileNameRequired: 'Informe o nome do arquivo.',
  adjustmentTooLarge: `Com o ajuste, o saldo inicial da conta passaria de ${formatBRL(MAX_INITIAL_BALANCE)}. Desligue “Manter o saldo atual da conta” e tente de novo.`,
  batchNotFound: 'Importação não encontrada.',
  nothingSaved: 'Nada foi salvo',
} as const;
