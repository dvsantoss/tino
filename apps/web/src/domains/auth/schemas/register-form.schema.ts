import { emailSchema, passwordSchema, userNameSchema } from '@repo/shared';
import { z } from 'zod';

// Os mesmos schemas da API: a saída é o corpo que ela espera
export const registerFormSchema = z.object({
  name: userNameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export type RegisterFormValues = z.input<typeof registerFormSchema>;

export type RegisterFormField = keyof RegisterFormValues;

export type RegisterFormErrors = Partial<Record<RegisterFormField, string>>;

export const REGISTER_FORM_FIELDS: RegisterFormField[] = ['name', 'email', 'password'];

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toRegisterFormErrors(
  error: z.ZodError<z.output<typeof registerFormSchema>>,
): RegisterFormErrors {
  const { fieldErrors } = z.flattenError(error);
  return {
    name: fieldErrors.name?.[0],
    email: fieldErrors.email?.[0],
    password: fieldErrors.password?.[0],
  };
}
