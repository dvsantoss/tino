import { SEED_PASSWORD, SEED_USER } from '@repo/database';
import { describe, expect, it } from 'vitest';

import { comparePassword, hashPassword, hashPasswordSync } from '@shared/utils/hash.js';

const PASSWORD = 'Senha@123';

describe('hash', () => {
  it('gera um hash bcrypt de 12 rounds, diferente da senha', async () => {
    const passwordHash = await hashPassword(PASSWORD);

    expect(passwordHash).toMatch(/^\$2b\$12\$.{53}$/);
    expect(passwordHash).not.toContain(PASSWORD);
  });

  it('gera hashes diferentes para a mesma senha (salt aleatório)', async () => {
    expect(await hashPassword(PASSWORD)).not.toBe(await hashPassword(PASSWORD));
  });

  it('aceita a senha certa e recusa outra', async () => {
    const passwordHash = await hashPassword(PASSWORD);

    expect(await comparePassword(PASSWORD, passwordHash)).toBe(true);
    expect(await comparePassword('senha@123', passwordHash)).toBe(false);
    expect(await comparePassword(` ${PASSWORD}`, passwordHash)).toBe(false);
  });

  it('gera, na versão síncrona, um hash compatível', async () => {
    const passwordHash = hashPasswordSync(PASSWORD);

    expect(passwordHash).toMatch(/^\$2b\$12\$/);
    expect(await comparePassword(PASSWORD, passwordHash)).toBe(true);
  });

  it('confere que o hash do usuário do seed é o da senha de desenvolvimento', async () => {
    expect(SEED_USER.passwordHash).toMatch(/^\$2b\$12\$/);
    expect(await comparePassword(SEED_PASSWORD, SEED_USER.passwordHash)).toBe(true);
  });
});
