import { AUTH_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { readSeedUser, SEED_PRODUCTION_MESSAGE, SeedUserError } from './seed-user.js';

const VALID = {
  SEED_USER_NAME: ' Exemplo ',
  SEED_USER_EMAIL: ' Exemplo@Tino.Local ',
  SEED_USER_PASSWORD: 'Exemplo@123',
};

function errorOf(env: NodeJS.ProcessEnv) {
  try {
    readSeedUser(env);
  } catch (error) {
    if (error instanceof SeedUserError) return error.message;
    throw error;
  }
  throw new Error('era esperado erro');
}

describe('readSeedUser', () => {
  it('devolve nome e e-mail normalizados e a senha como foi escrita', () => {
    expect(readSeedUser(VALID)).toEqual({
      name: 'Exemplo',
      email: 'exemplo@tino.local',
      password: 'Exemplo@123',
    });
  });

  it.each(['SEED_USER_NAME', 'SEED_USER_EMAIL', 'SEED_USER_PASSWORD'] as const)(
    'diz onde definir %s quando falta',
    (variable) => {
      expect(errorOf({ ...VALID, [variable]: undefined })).toBe(
        `Defina ${variable} em packages/database/.env (veja o .env.example).`,
      );
    },
  );

  it('trata valor vazio como ausente', () => {
    expect(errorOf({ ...VALID, SEED_USER_EMAIL: '' })).toContain('Defina SEED_USER_EMAIL');
  });

  it('usa a regra do cadastro para senha fraca e e-mail inválido', () => {
    expect(errorOf({ ...VALID, SEED_USER_PASSWORD: 'senhafraca' })).toBe(
      `SEED_USER_PASSWORD: ${AUTH_MESSAGES.passwordWeak}`,
    );
    expect(errorOf({ ...VALID, SEED_USER_EMAIL: 'exemplo' })).toBe(
      `SEED_USER_EMAIL: ${AUTH_MESSAGES.emailInvalid}`,
    );
  });

  it('junta todos os erros numa mensagem só', () => {
    expect(errorOf({}).split('\n')).toHaveLength(3);
  });

  it('recusa rodar em produção', () => {
    expect(errorOf({ ...VALID, NODE_ENV: 'production' })).toBe(SEED_PRODUCTION_MESSAGE);
  });
});
