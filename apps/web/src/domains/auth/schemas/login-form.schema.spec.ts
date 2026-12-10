import { AUTH_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { loginFormSchema, toLoginFormErrors } from '@/domains/auth/schemas/login-form.schema';

describe('loginFormSchema', () => {
  it('devolve o corpo da API, com o e-mail normalizado e a senha como digitada', () => {
    const result = loginFormSchema.parse({ email: ' Ana@Exemplo.com ', password: ' abc ' });

    expect(result).toEqual({ email: 'ana@exemplo.com', password: ' abc ' });
  });

  it('traz a primeira mensagem de cada campo inválido', () => {
    const result = loginFormSchema.safeParse({ email: 'ana@', password: '' });
    if (result.success) throw new Error('era esperado erro de validação');

    expect(toLoginFormErrors(result.error)).toEqual({
      email: AUTH_MESSAGES.emailInvalid,
      password: AUTH_MESSAGES.passwordRequired,
    });
  });
});
