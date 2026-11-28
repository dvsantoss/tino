import { formatBRL } from './money.ts';

// Mesma ordem do enum no banco e dos grupos da tela de Contas
export const ACCOUNT_TYPES = ['CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD'] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_NAME_MAX_LENGTH = 40;

// R$ 10.000.000,00: cabe com folga no inteiro de 32 bits do banco (até ~R$ 21 milhões)
export const MAX_INITIAL_BALANCE = 1_000_000_000;

// Regras iguais no formulário e na API: as duas validações usam estas mensagens
export const ACCOUNT_MESSAGES = {
  nameRequired: 'Informe o nome da conta.',
  nameTooLong: `Use até ${ACCOUNT_NAME_MAX_LENGTH} caracteres.`,
  nameTaken: 'Você já tem uma conta com esse nome.',
  typeRequired: 'Escolha o tipo da conta.',
  balanceInvalid: 'Informe um valor em reais, como 1.234,56.',
  balanceTooLarge: `O valor máximo é ${formatBRL(MAX_INITIAL_BALANCE)}.`,
  hasTransactions:
    'Essa conta tem transações e não pode ser excluída. Arquive-a para escondê-la das listas.',
  notFound: 'Conta não encontrada.',
} as const;
