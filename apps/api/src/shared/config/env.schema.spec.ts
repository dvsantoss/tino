import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { PRODUCTION_DEV_USER_MESSAGE, envSchema } from '@shared/config/env.schema.js';

const VALID = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/tino',
  DEV_USER_EMAIL: 'davi@tino.local',
  JWT_SECRET: 'a'.repeat(32),
  SESSION_TTL_SECONDS: '28800',
};

const SESSION_TTL_MESSAGE = 'SESSION_TTL_SECONDS deve ser um inteiro positivo, em segundos.';

function without(key: keyof typeof VALID): NodeJS.ProcessEnv {
  const source: NodeJS.ProcessEnv = { ...VALID };
  delete source[key];
  return source;
}

function fieldErrors(source: NodeJS.ProcessEnv) {
  const result = envSchema.safeParse(source);
  if (result.success) throw new Error('era esperado erro de validação');
  return z.flattenError(result.error).fieldErrors;
}

describe('envSchema', () => {
  it('aceita a configuração de desenvolvimento', () => {
    const result = envSchema.safeParse(VALID);

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ DEV_USER_EMAIL: 'davi@tino.local', PORT: 3333 });
  });

  it('usa development quando NODE_ENV não está definido', () => {
    expect(envSchema.safeParse(without('NODE_ENV')).data?.NODE_ENV).toBe('development');
  });

  it('recusa DEV_USER_EMAIL ausente', () => {
    expect(fieldErrors(without('DEV_USER_EMAIL')).DEV_USER_EMAIL).toHaveLength(1);
  });

  it('recusa DEV_USER_EMAIL que não é e-mail', () => {
    expect(fieldErrors({ ...VALID, DEV_USER_EMAIL: 'davi' }).DEV_USER_EMAIL).toHaveLength(1);
  });

  it('recusa subir em produção com o usuário de desenvolvimento', () => {
    expect(fieldErrors({ ...VALID, NODE_ENV: 'production' }).NODE_ENV).toEqual([
      PRODUCTION_DEV_USER_MESSAGE,
    ]);
  });

  it('converte SESSION_TTL_SECONDS para número', () => {
    expect(envSchema.parse(VALID).SESSION_TTL_SECONDS).toBe(28800);
  });

  it('recusa JWT_SECRET ausente', () => {
    expect(fieldErrors(without('JWT_SECRET')).JWT_SECRET).toEqual(['JWT_SECRET é obrigatório.']);
  });

  it('recusa JWT_SECRET com menos de 32 caracteres', () => {
    expect(fieldErrors({ ...VALID, JWT_SECRET: 'a'.repeat(31) }).JWT_SECRET).toEqual([
      'JWT_SECRET deve ter no mínimo 32 caracteres. Gere com: openssl rand -base64 48',
    ]);
  });

  it('recusa SESSION_TTL_SECONDS ausente, sem valor padrão', () => {
    expect(fieldErrors(without('SESSION_TTL_SECONDS')).SESSION_TTL_SECONDS).toEqual([
      SESSION_TTL_MESSAGE,
    ]);
  });

  it.each(['0', '-1', '1.5', 'oito horas', ''])('recusa SESSION_TTL_SECONDS %j', (ttl) => {
    expect(fieldErrors({ ...VALID, SESSION_TTL_SECONDS: ttl }).SESSION_TTL_SECONDS).toEqual([
      SESSION_TTL_MESSAGE,
    ]);
  });
});
