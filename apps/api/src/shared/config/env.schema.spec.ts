import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { envSchema } from '@shared/config/env.schema.js';

const VALID = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/tino',
  WEB_URL: 'http://localhost:3000',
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
    expect(result.data).toMatchObject({ WEB_URL: 'http://localhost:3000', PORT: 3333 });
  });

  it('usa development quando NODE_ENV não está definido', () => {
    expect(envSchema.safeParse(without('NODE_ENV')).data?.NODE_ENV).toBe('development');
  });

  it('recusa WEB_URL ausente ou que não é URL', () => {
    expect(fieldErrors(without('WEB_URL')).WEB_URL).toHaveLength(1);
    expect(fieldErrors({ ...VALID, WEB_URL: 'localhost:3000' }).WEB_URL).toHaveLength(1);
  });

  it('guarda só a origem do WEB_URL, sem barra nem caminho', () => {
    expect(envSchema.parse({ ...VALID, WEB_URL: 'https://tino.app/entrar' }).WEB_URL).toBe(
      'https://tino.app',
    );
  });

  it('sobe em produção: o usuário de desenvolvimento não existe mais', () => {
    expect(envSchema.safeParse({ ...VALID, NODE_ENV: 'production' }).success).toBe(true);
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
