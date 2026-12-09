import { formatBRL } from './money.ts';

// Mesmos valores do enum no banco
export const TRANSACTION_TYPES = ['EXPENSE', 'INCOME', 'TRANSFER'] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

// Receita e despesa: têm categoria e uma linha só; a transferência tem duas pontas
export const ENTRY_TYPES = ['EXPENSE', 'INCOME'] as const;

export type EntryType = (typeof ENTRY_TYPES)[number];

// R$ 10.000.000,00, o mesmo teto do saldo inicial: cabe no inteiro de 32 bits do banco
export const MAX_TRANSACTION_AMOUNT = 1_000_000_000;

export const TRANSACTION_DESCRIPTION_MAX_LENGTH = 80;

export const TRANSACTION_NOTE_MAX_LENGTH = 500;

// Linhas por página do extrato
export const TRANSACTIONS_PAGE_SIZE = 50;

// O mesmo limite da descrição: buscar mais que isso nunca acharia nada
export const TRANSACTION_SEARCH_MAX_LENGTH = TRANSACTION_DESCRIPTION_MAX_LENGTH;

// Regras iguais no formulário e na API: as duas validações usam estas mensagens
export const TRANSACTION_MESSAGES = {
  typeRequired: 'Escolha o tipo da transação.',
  amountRequired: 'Informe um valor maior que zero.',
  amountInvalid: 'Informe um valor em reais, como 1.234,56.',
  amountTooLarge: `O valor máximo é ${formatBRL(MAX_TRANSACTION_AMOUNT)}.`,
  descriptionTooLong: `Use até ${TRANSACTION_DESCRIPTION_MAX_LENGTH} caracteres.`,
  noteTooLong: `Use até ${TRANSACTION_NOTE_MAX_LENGTH} caracteres.`,
  dateInvalid: 'Informe uma data válida.',
  accountRequired: 'Escolha uma conta.',
  accountArchived: 'Essa conta está arquivada. Escolha uma conta ativa.',
  accountNotFound: 'Conta não encontrada.',
  categoryRequired: 'Escolha uma categoria.',
  categoryWrongType: {
    EXPENSE: 'Escolha uma categoria de despesa.',
    INCOME: 'Escolha uma categoria de receita.',
  },
  categoryNotFound: 'Categoria não encontrada.',
  periodInvalid: 'Informe um período válido.',
  periodOrderInvalid: 'A data inicial deve ser anterior à final.',
  amountRangeInvalid: 'O valor mínimo deve ser menor que o máximo.',
  filtersInvalid: 'Informe filtros válidos.',
  transactionNotFound: 'Transação não encontrada.',
  fromAccountRequired: 'Escolha a conta de origem.',
  toAccountRequired: 'Escolha a conta de destino.',
  sameAccount: 'Escolha contas diferentes.',
  typeChangeNotAllowed:
    'Não dá para trocar entre transferência e receita ou despesa. Exclua e lance de novo.',
} as const;

// Descrição de uma transferência gravada sem descrição
export function transferDescription(toAccountName: string): string {
  return `Transferência para ${toAccountName}`;
}
