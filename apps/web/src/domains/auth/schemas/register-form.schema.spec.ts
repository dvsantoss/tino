import { AUTH_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  registerFormSchema,
  toRegisterFormErrors,
} from '@/domains/auth/schemas/register-form.schema';

describe('registerFormSchema', () => {
  it('devolve o corpo da API, com nome e e-mail normalizados e a senha como digitada', () => {
    const result = registerFormSchema.parse({
      name: '  Ana  ',
      email: ' Ana@Exemplo.com ',
      password: ' Senha@123 ',
    });

    expect(result).toEqual({ name: 'Ana', email: 'ana@exemplo.com', password: ' Senha@123 ' });
  });

  it('traz a primeira mensagem de cada campo inválido', () => {
    const result = registerFormSchema.safeParse({ name: '', email: 'ana@', password: '' });
    if (result.success) throw new Error('era esperado erro de validação');

    expect(toRegisterFormErrors(result.error)).toEqual({
      name: AUTH_MESSAGES.nameRequired,
      email: AUTH_MESSAGES.emailInvalid,
      password: AUTH_MESSAGES.passwordRequired,
    });
  });

  it('deixa sem mensagem o campo válido', () => {
    const result = registerFormSchema.safeParse({
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'senha123',
    });
    if (result.success) throw new Error('era esperado erro de validação');

    expect(toRegisterFormErrors(result.error)).toEqual({
      name: undefined,
      email: undefined,
      password: AUTH_MESSAGES.passwordWeak,
    });
  });
});
