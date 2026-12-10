import { createDefaultCategories } from '@repo/database';
import { AUTH_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { register } from '@modules/auth/auth.service.js';
import { verifySessionToken } from '@modules/auth/auth.token.js';
import { prisma } from '@shared/database/prisma.js';
import { ConflictError } from '@shared/errors/http-error.js';
import { comparePassword } from '@shared/utils/hash.js';

// Mantém a função real; cada teste pode forçar uma falha
vi.mock('@repo/database', async (importOriginal) => {
  const original = await importOriginal<typeof import('@repo/database')>();
  return { ...original, createDefaultCategories: vi.fn(original.createDefaultCategories) };
});

const PASSWORD = 'Senha@123';
const emails: string[] = [];

function newEmail() {
  const email = `register-${crypto.randomUUID()}@test.local`;
  emails.push(email);
  return email;
}

describe('register', () => {
  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('cria o usuário e devolve só id, nome e e-mail, com um token de sessão dele', async () => {
    const email = newEmail();

    const { token, user } = await register({ name: 'Ana', email, password: PASSWORD });

    expect(user).toEqual({ id: expect.any(String) as string, name: 'Ana', email });
    expect(verifySessionToken(token).sub).toBe(user.id);
    expect(await prisma.user.count({ where: { id: user.id } })).toBe(1);
  });

  it('cria todas as categorias padrão do usuário novo', async () => {
    const { user } = await register({ name: 'Ana', email: newEmail(), password: PASSWORD });
    const count = await prisma.category.count({ where: { userId: user.id } });

    // Idempotente: rodar de novo não cria nada, então já estavam todas lá
    await vi.mocked(createDefaultCategories)(prisma, user.id);

    expect(count).toBeGreaterThan(0);
    expect(await prisma.category.count({ where: { userId: user.id } })).toBe(count);
  });

  it('guarda a senha só como hash bcrypt de 12 rounds', async () => {
    const { user } = await register({ name: 'Ana', email: newEmail(), password: PASSWORD });
    const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

    expect(passwordHash).toMatch(/^\$2b\$12\$/);
    expect(passwordHash).not.toContain(PASSWORD);
    expect(await comparePassword(PASSWORD, passwordHash)).toBe(true);
  });

  it('recusa e-mail que já tem conta, sem mexer na conta existente', async () => {
    const email = newEmail();
    const { user } = await register({ name: 'Ana', email, password: PASSWORD });

    const attempt = register({ name: 'Outra', email, password: 'Outra@123' });

    await expect(attempt).rejects.toThrow(new ConflictError(AUTH_MESSAGES.emailTaken));
    expect(await prisma.user.findUniqueOrThrow({ where: { email } })).toMatchObject({
      id: user.id,
      name: 'Ana',
    });
  });

  it('cria só uma conta quando dois cadastros com o mesmo e-mail chegam juntos', async () => {
    const email = newEmail();

    const results = await Promise.allSettled([
      register({ name: 'Ana', email, password: PASSWORD }),
      register({ name: 'Ana', email, password: PASSWORD }),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((result) => result.status === 'rejected')?.reason).toEqual(
      new ConflictError(AUTH_MESSAGES.emailTaken),
    );
    expect(await prisma.user.count({ where: { email } })).toBe(1);
  });

  it('responde e-mail em uso quando o banco recusa o e-mail repetido (P2002)', async () => {
    const email = newEmail();
    await register({ name: 'Ana', email, password: PASSWORD });
    // Simula o outro cadastro terminando entre a checagem e a gravação
    const findUnique = vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce(null);

    const attempt = register({ name: 'Outra', email, password: PASSWORD });

    await expect(attempt).rejects.toThrow(new ConflictError(AUTH_MESSAGES.emailTaken));
    expect(findUnique).toHaveBeenCalledOnce();
    expect(await prisma.user.count({ where: { email } })).toBe(1);
  });

  it('não grava o usuário quando criar as categorias falha', async () => {
    const email = newEmail();
    vi.mocked(createDefaultCategories).mockRejectedValueOnce(new Error('falha nas categorias'));

    await expect(register({ name: 'Ana', email, password: PASSWORD })).rejects.toThrow(
      'falha nas categorias',
    );
    expect(await prisma.user.count({ where: { email } })).toBe(0);
  });
});
