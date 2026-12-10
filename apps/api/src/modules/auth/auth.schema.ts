import { emailSchema, passwordSchema, userNameSchema } from '@repo/shared';
import { z } from 'zod';

export const registerSchema = z.object({
  name: userNameSchema,
  email: emailSchema,
  password: passwordSchema,
});

// Lista branca da saída: o que não está aqui (como o passwordHash) nunca vai na resposta
export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
