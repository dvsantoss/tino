import { MAX_TRANSACTION_AMOUNT, TRANSACTION_MESSAGES } from './transactions.ts';

// Meses da grade de cópia: o mês da tela e os 11 seguintes
export const BUDGET_COPY_MONTHS = 12;

export const MAX_BUDGET_AMOUNT = MAX_TRANSACTION_AMOUNT;

// Regras iguais no formulário e na API: as duas validações usam estas mensagens
export const BUDGET_MESSAGES = {
  amountRequired: TRANSACTION_MESSAGES.amountRequired,
  amountInvalid: TRANSACTION_MESSAGES.amountInvalid,
  amountTooLarge: TRANSACTION_MESSAGES.amountTooLarge,
  monthInvalid: 'Informe um mês válido.',
  monthRepeated: 'Cada mês só pode aparecer uma vez.',
  monthCountInvalid: `Escolha de 1 a ${BUDGET_COPY_MONTHS} meses.`,
  categoryRepeated: 'Cada categoria só pode ter um orçamento por mês.',
  categoryNotFound: 'Categoria não encontrada.',
  categoryNotExpense: 'Só categorias de despesa têm orçamento.',
  categoryIsSubcategory: 'Subcategorias não têm orçamento próprio; use o da categoria.',
  copySourceEmpty: 'O mês anterior não tem orçamento para copiar.',
  copyTargetsRequired: 'Escolha ao menos um mês.',
  copyTargetOutOfRange: `Escolha meses entre os ${BUDGET_COPY_MONTHS} seguintes ao mês copiado.`,
} as const;
