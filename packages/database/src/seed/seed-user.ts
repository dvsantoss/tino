import { emailSchema, passwordSchema, userNameSchema } from '@repo/shared';

export type SeedUserInput = { name: string; email: string; password: string };

const FIELDS = [
  ['name', 'SEED_USER_NAME', userNameSchema],
  ['email', 'SEED_USER_EMAIL', emailSchema],
  ['password', 'SEED_USER_PASSWORD', passwordSchema],
] as const;

export const SEED_PRODUCTION_MESSAGE = 'O seed não roda em produção.';

export class SeedUserError extends Error {}

// Usuário de exemplo vindo do .env, validado com as mesmas regras do cadastro
export function readSeedUser(env: NodeJS.ProcessEnv = process.env): SeedUserInput {
  if (env.NODE_ENV === 'production') throw new SeedUserError(SEED_PRODUCTION_MESSAGE);

  const user: Partial<SeedUserInput> = {};
  const errors: string[] = [];

  for (const [key, variable, schema] of FIELDS) {
    const value = env[variable];
    if (value === undefined || value === '') {
      errors.push(`Defina ${variable} em packages/database/.env (veja o .env.example).`);
      continue;
    }

    const parsed = schema.safeParse(value);
    if (parsed.success) user[key] = parsed.data;
    else errors.push(`${variable}: ${parsed.error.issues[0]?.message}`);
  }

  if (errors.length > 0) throw new SeedUserError(errors.join('\n'));

  return user as SeedUserInput;
}
