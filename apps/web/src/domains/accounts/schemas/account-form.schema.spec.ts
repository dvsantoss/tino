import { ACCOUNT_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  accountFormSchema,
  toAccountFormErrors,
  type AccountFormValues,
} from '@/domains/accounts/schemas/account-form.schema';

const VALID: AccountFormValues = { name: 'Carteira', type: 'CASH', initialBalance: '340,25' };

function errorsOf(values: Partial<AccountFormValues>) {
  const result = accountFormSchema.safeParse({ ...VALID, ...values });
  if (result.success) throw new Error('era esperado erro de validação');
  return toAccountFormErrors(result.error);
}

describe('accountFormSchema', () => {
  it('devolve o corpo da API, com o nome sem espaços nas pontas e o saldo em centavos', () => {
    expect(accountFormSchema.parse({ ...VALID, name: ' Carteira ' })).toEqual({
      name: 'Carteira',
      type: 'CASH',
      initialBalance: 34025,
    });
  });

  it('usa zero quando o saldo inicial fica vazio', () => {
    expect(accountFormSchema.parse({ ...VALID, initialBalance: '  ' }).initialBalance).toBe(0);
  });

  it('no cartão, guarda o saldo devedor como negativo', () => {
    expect(
      accountFormSchema.parse({ name: 'Cartão', type: 'CREDIT_CARD', initialBalance: '1.284,90' })
        .initialBalance,
    ).toBe(-128490);
  });

  it('aceita saldo negativo nos outros tipos', () => {
    expect(accountFormSchema.parse({ ...VALID, initialBalance: '-200,00' }).initialBalance).toBe(
      -20000,
    );
  });

  it.each([
    ['', ACCOUNT_MESSAGES.nameRequired],
    ['   ', ACCOUNT_MESSAGES.nameRequired],
    ['a'.repeat(41), ACCOUNT_MESSAGES.nameTooLong],
  ])('recusa o nome "%s"', (name, message) => {
    expect(errorsOf({ name }).name).toBe(message);
  });

  it('recusa tipo fora da lista', () => {
    expect(errorsOf({ type: '' as AccountFormValues['type'] }).type).toBe(
      ACCOUNT_MESSAGES.typeRequired,
    );
  });

  it.each([
    ['abc', ACCOUNT_MESSAGES.balanceInvalid],
    ['12,345', ACCOUNT_MESSAGES.balanceInvalid],
    ['10.000.000,01', ACCOUNT_MESSAGES.balanceTooLarge],
    ['-10.000.000,01', ACCOUNT_MESSAGES.balanceTooLarge],
  ])('recusa o saldo "%s"', (initialBalance, message) => {
    expect(errorsOf({ initialBalance }).initialBalance).toBe(message);
  });

  it('aceita o limite exato', () => {
    expect(accountFormSchema.safeParse({ ...VALID, initialBalance: '10.000.000,00' }).success).toBe(
      true,
    );
  });

  it('mostra os erros de todos os campos de uma vez', () => {
    expect(errorsOf({ name: '', initialBalance: 'abc' })).toEqual({
      name: ACCOUNT_MESSAGES.nameRequired,
      type: undefined,
      initialBalance: ACCOUNT_MESSAGES.balanceInvalid,
    });
  });
});
