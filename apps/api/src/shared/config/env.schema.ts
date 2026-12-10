import { z } from 'zod';

export const PRODUCTION_DEV_USER_MESSAGE =
  'Sem login, a API não roda em produção: o usuário de desenvolvimento (DEV_USER_EMAIL) é só para desenvolvimento. O login chega na T08.';

const SESSION_TTL_MESSAGE = 'SESSION_TTL_SECONDS deve ser um inteiro positivo, em segundos.';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3333),
    DATABASE_URL: z.url(),
    // Usuário fixo no lugar da sessão; sai quando o login existir
    DEV_USER_EMAIL: z.email(),
    // Segredo HMAC curto pode ser quebrado por força bruta offline
    JWT_SECRET: z
      .string({ error: 'JWT_SECRET é obrigatório.' })
      .min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres. Gere com: openssl rand -base64 48'),
    // Uma só validade para o token e o cookie da sessão
    SESSION_TTL_SECONDS: z.coerce
      .number({ error: SESSION_TTL_MESSAGE })
      .int(SESSION_TTL_MESSAGE)
      .positive(SESSION_TTL_MESSAGE),
  })
  .refine((env) => env.NODE_ENV !== 'production', {
    path: ['NODE_ENV'],
    message: PRODUCTION_DEV_USER_MESSAGE,
  });

export type Env = z.infer<typeof envSchema>;
