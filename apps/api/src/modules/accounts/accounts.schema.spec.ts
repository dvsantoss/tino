import { ACCOUNT_MESSAGES, MAX_INITIAL_BALANCE } from '@repo/shared';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';

import {
  accountParamsSchema,
  createAccountSchema,
  updateAccountSchema,
} from '@modules/accounts/accounts.schema.js';

const VALID = { name: 'Conta corrente', type: 'CHECKING', initialBalance: 123456 };

function errorOf(schema: ZodType, input: unknown): string | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe('createAccountSchema', () => {
  it('aceita uma conta válida e tira os espaços das pontas do nome', () => {
    expect(createAccountSchema.parse({ ...VALID, name: '  Carteira  ' })).toEqual({
      ...VALID,
      name: 'Carteira',
    });
  });

  it('usa saldo inicial zero quando ele não vem', () => {
    expect(createAccountSchema.parse({ name: 'Carteira', type: 'CASH' }).initialBalance).toBe(0);
  });

  it('aceita saldo negativo (cheque especial ou dívida do cartão)', () => {
    expect(createAccountSchema.safeParse({ ...VALID, initialBalance: -20000 }).success).toBe(true);
  });

  it('descarta campos que não são da conta, como o id do usuário', () => {
    expect(createAccountSchema.parse({ ...VALID, userId: 'outro' })).not.toHaveProperty('userId');
  });

  it.each([
    ['ausente', undefined],
    ['vazio', ''],
    ['só com espaços', '   '],
  ])('recusa nome %s', (_case, value) => {
    expect(errorOf(createAccountSchema, { ...VALID, name: value })).toBe(
      ACCOUNT_MESSAGES.nameRequired,
    );
  });

  it('recusa nome com mais de 40 caracteres, mas aceita 40', () => {
    expect(errorOf(createAccountSchema, { ...VALID, name: 'a'.repeat(41) })).toBe(
      ACCOUNT_MESSAGES.nameTooLong,
    );
    expect(errorOf(createAccountSchema, { ...VALID, name: 'a'.repeat(40) })).toBeUndefined();
  });

  it.each([undefined, 'POUPANCA', ''])('recusa tipo %s', (value) => {
    expect(errorOf(createAccountSchema, { ...VALID, type: value })).toBe(
      ACCOUNT_MESSAGES.typeRequired,
    );
  });

  it.each([10.5, '1000', null])('recusa saldo inicial que não é centavo inteiro: %s', (value) => {
    expect(errorOf(createAccountSchema, { ...VALID, initialBalance: value })).toBe(
      ACCOUNT_MESSAGES.balanceInvalid,
    );
  });

  it('recusa saldo inicial além do limite, para mais ou para menos', () => {
    for (const value of [MAX_INITIAL_BALANCE + 1, -MAX_INITIAL_BALANCE - 1]) {
      expect(errorOf(createAccountSchema, { ...VALID, initialBalance: value })).toBe(
        ACCOUNT_MESSAGES.balanceTooLarge,
      );
    }
    expect(
      errorOf(createAccountSchema, { ...VALID, initialBalance: -MAX_INITIAL_BALANCE }),
    ).toBeUndefined();
  });
});

describe('updateAccountSchema', () => {
  it('aceita só uma parte dos campos', () => {
    expect(updateAccountSchema.parse({ archived: true })).toEqual({ archived: true });
  });

  it('recusa corpo vazio', () => {
    expect(errorOf(updateAccountSchema, {})).toBe('Informe ao menos um campo para alterar.');
  });

  it('aplica as mesmas regras da criação aos campos enviados', () => {
    expect(errorOf(updateAccountSchema, { name: ' ' })).toBe(ACCOUNT_MESSAGES.nameRequired);
  });
});

describe('accountParamsSchema', () => {
  it('recusa id que não é uuid com a mensagem de conta não encontrada', () => {
    expect(errorOf(accountParamsSchema, { id: 'abc' })).toBe(ACCOUNT_MESSAGES.notFound);
    expect(accountParamsSchema.safeParse({ id: crypto.randomUUID() }).success).toBe(true);
  });
});
