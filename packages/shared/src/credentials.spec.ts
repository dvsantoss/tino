import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';

import {
  AUTH_MESSAGES,
  emailSchema,
  loginPasswordSchema,
  passwordSchema,
  userNameSchema,
} from './credentials.ts';

function messages(schema: ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

function firstMessage(schema: ZodType, value: unknown): string | undefined {
  return messages(schema, value)[0];
}

describe('passwordSchema', () => {
  it('aceita a senha com as quatro classes de caractere e a devolve como digitada', () => {
    expect(passwordSchema.parse('Senha@123')).toBe('Senha@123');
  });

  it('não corta espaços: eles fazem parte da senha', () => {
    expect(passwordSchema.parse('  Senha 123  ')).toBe('  Senha 123  ');
  });

  it('aceita de 8 a 64 caracteres', () => {
    expect(passwordSchema.safeParse('Aa1@aaaa').success).toBe(true);
    expect(passwordSchema.safeParse(`Aa1@${'a'.repeat(60)}`).success).toBe(true);
  });

  it('recusa menos de 8 e mais de 64 caracteres', () => {
    expect(firstMessage(passwordSchema, 'Aa1@aaa')).toBe(AUTH_MESSAGES.passwordTooShort);
    expect(firstMessage(passwordSchema, `Aa1@${'a'.repeat(61)}`)).toBe(
      AUTH_MESSAGES.passwordTooLong,
    );
  });

  it.each([
    ['maiúscula', 'senha@123'],
    ['minúscula', 'SENHA@123'],
    ['número', 'Senha@abc'],
    ['caractere especial', 'Senha1234'],
  ])('recusa a senha sem %s', (_missing, password) => {
    expect(messages(passwordSchema, password)).toEqual([AUTH_MESSAGES.passwordWeak]);
  });

  it('pede a senha quando ela falta ou está vazia', () => {
    expect(firstMessage(passwordSchema, undefined)).toBe(AUTH_MESSAGES.passwordRequired);
    expect(firstMessage(passwordSchema, '')).toBe(AUTH_MESSAGES.passwordRequired);
  });
});

describe('emailSchema', () => {
  it('tira os espaços das pontas e passa para minúsculas', () => {
    expect(emailSchema.parse('  Ana.Souza@Exemplo.COM ')).toBe('ana.souza@exemplo.com');
  });

  it.each([undefined, '', 'ana', 'ana@', 'ana @x.com'])('recusa %j', (email) => {
    expect(messages(emailSchema, email)).toEqual([AUTH_MESSAGES.emailInvalid]);
  });

  it('aceita até 254 caracteres', () => {
    const domain = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.com`;
    const email = `${'x'.repeat(254 - domain.length - 1)}@${domain}`;

    expect(email).toHaveLength(254);
    expect(emailSchema.safeParse(email).success).toBe(true);
    expect(messages(emailSchema, `x${email}`)).toEqual([AUTH_MESSAGES.emailTooLong]);
  });
});

describe('userNameSchema', () => {
  it('tira os espaços das pontas', () => {
    expect(userNameSchema.parse('  Ana Souza ')).toBe('Ana Souza');
  });

  it('pede o nome quando ele falta ou só tem espaços', () => {
    expect(firstMessage(userNameSchema, undefined)).toBe(AUTH_MESSAGES.nameRequired);
    expect(firstMessage(userNameSchema, '   ')).toBe(AUTH_MESSAGES.nameRequired);
  });

  it('aceita de 2 a 60 caracteres', () => {
    expect(firstMessage(userNameSchema, 'A')).toBe(AUTH_MESSAGES.nameTooShort);
    expect(userNameSchema.safeParse('Al').success).toBe(true);
    expect(userNameSchema.safeParse('a'.repeat(60)).success).toBe(true);
    expect(firstMessage(userNameSchema, 'a'.repeat(61))).toBe(AUTH_MESSAGES.nameTooLong);
  });
});

describe('loginPasswordSchema', () => {
  it('pede a senha quando ela falta ou está vazia', () => {
    expect(firstMessage(loginPasswordSchema, undefined)).toBe(AUTH_MESSAGES.passwordRequired);
    expect(firstMessage(loginPasswordSchema, '')).toBe(AUTH_MESSAGES.passwordRequired);
  });

  it('aceita senha fora da regra de força do cadastro', () => {
    expect(loginPasswordSchema.safeParse('abc').success).toBe(true);
  });

  it('mantém o teto de 64 caracteres', () => {
    expect(loginPasswordSchema.safeParse('a'.repeat(64)).success).toBe(true);
    expect(firstMessage(loginPasswordSchema, 'a'.repeat(65))).toBe(AUTH_MESSAGES.passwordTooLong);
  });

  it('não tira os espaços da senha', () => {
    expect(loginPasswordSchema.parse('  Senha@123 ')).toBe('  Senha@123 ');
  });
});
