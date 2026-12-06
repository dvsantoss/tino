import { z } from 'zod';

export const PRODUCTION_DEV_USER_MESSAGE =
  'Sem login, a API não roda em produção: o usuário de desenvolvimento (DEV_USER_EMAIL) é só para desenvolvimento. O login chega na T08.';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3333),
    DATABASE_URL: z.url(),
    // Usuário fixo no lugar da sessão; sai quando o login existir
    DEV_USER_EMAIL: z.email(),
  })
  .refine((env) => env.NODE_ENV !== 'production', {
    path: ['NODE_ENV'],
    message: PRODUCTION_DEV_USER_MESSAGE,
  });

export type Env = z.infer<typeof envSchema>;
