import { describe, expect, it } from 'vitest';

import { MAX_INITIAL_BALANCE } from './accounts.ts';
import {
  ENTRY_TYPES,
  MAX_TRANSACTION_AMOUNT,
  TRANSACTION_MESSAGES,
  TRANSACTION_TYPES,
  TRANSACTIONS_PAGE_SIZE,
  transferDescription,
} from './transactions.ts';

const NBSP = '\u00A0';

describe('transactions', () => {
  it('lista os tipos do enum do banco', () => {
    expect(TRANSACTION_TYPES).toEqual(['EXPENSE', 'INCOME', 'TRANSFER']);
  });

  it('lança só despesa e receita pelo formulário', () => {
    expect(ENTRY_TYPES).toEqual(['EXPENSE', 'INCOME']);
  });

  it('usa o mesmo teto do saldo inicial', () => {
    expect(MAX_TRANSACTION_AMOUNT).toBe(MAX_INITIAL_BALANCE);
  });

  it('monta as mensagens com os limites', () => {
    expect(TRANSACTION_MESSAGES.amountTooLarge).toBe(`O valor máximo é R$${NBSP}10.000.000,00.`);
    expect(TRANSACTION_MESSAGES.descriptionTooLong).toBe('Use até 80 caracteres.');
    expect(TRANSACTION_MESSAGES.noteTooLong).toBe('Use até 500 caracteres.');
  });

  it('descreve a transferência sem descrição pelo destino', () => {
    expect(transferDescription('Conta digital')).toBe('Transferência para Conta digital');
  });

  it('pagina o extrato de 50 em 50', () => {
    expect(TRANSACTIONS_PAGE_SIZE).toBe(50);
  });
});
