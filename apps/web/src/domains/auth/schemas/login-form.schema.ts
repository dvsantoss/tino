import { emailSchema, loginPasswordSchema } from '@repo/shared';
import { z } from 'zod';

// Os mesmos schemas da API: a saída é o corpo que ela espera
export const loginFormSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export type LoginFormValues = z.input<typeof loginFormSchema>;

export type LoginFormField = keyof LoginFormValues;

export type LoginFormErrors = Partial<Record<LoginFormField, string>>;

export const LOGIN_FORM_FIELDS: LoginFormField[] = ['email', 'password'];

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toLoginFormErrors(
  error: z.ZodError<z.output<typeof loginFormSchema>>,
): LoginFormErrors {
  const { fieldErrors } = z.flattenError(error);
  return {
    email: fieldErrors.email?.[0],
    password: fieldErrors.password?.[0],
  };
}
