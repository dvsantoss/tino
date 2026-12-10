import { createDefaultCategories } from '@repo/database';
import { AUTH_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { isSessionRevoked } from '@modules/auth/auth.revocation.js';
import { DUMMY_PASSWORD_HASH, login, logout, register } from '@modules/auth/auth.service.js';
import { signSessionToken, verifySessionToken } from '@modules/auth/auth.token.js';
import { prisma } from '@shared/database/prisma.js';
import { ConflictError, UnauthorizedError } from '@shared/errors/http-error.js';
import { comparePassword } from '@shared/utils/hash.js';

// Mantém a função real; cada teste pode forçar uma falha
vi.mock('@repo/database', async (importOriginal) => {
  const original = await importOriginal<typeof import('@repo/database')>();
  return { ...original, createDefaultCategories: vi.fn(original.createDefaultCategories) };
});

// Mantém o bcrypt real; os testes do login conferem com qual hash ele comparou
vi.mock('@shared/utils/hash.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('@shared/utils/hash.js')>();
  return { ...original, comparePassword: vi.fn(original.comparePassword) };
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

describe('login', () => {
  const IP = '203.0.113.7';

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    vi.restoreAllMocks();
    vi.mocked(comparePassword).mockClear();
  });

  async function createUser() {
    const email = newEmail();
    const { user } = await register({ name: 'Ana', email, password: PASSWORD });
    return user;
  }

  function accessLogs(info: { mock: { calls: unknown[][] } }) {
    return info.mock.calls.map(([line]) => JSON.parse(String(line)) as Record<string, unknown>);
  }

  it('abre a sessão e devolve só id, nome e e-mail', async () => {
    const created = await createUser();

    const { token, user } = await login({ email: created.email, password: PASSWORD }, IP);

    expect(user).toEqual(created);
    expect(verifySessionToken(token).sub).toBe(created.id);
  });

  it('responde o mesmo erro para senha errada e e-mail sem conta', async () => {
    const { email } = await createUser();
    const expected = new UnauthorizedError(AUTH_MESSAGES.invalidCredentials);

    await expect(login({ email, password: 'Errada@123' }, IP)).rejects.toThrow(expected);
    await expect(login({ email: newEmail(), password: PASSWORD }, IP)).rejects.toThrow(expected);
  });

  it('compara a senha com o hash "dummy" quando o e-mail não tem conta', async () => {
    await expect(login({ email: newEmail(), password: PASSWORD }, IP)).rejects.toThrow(
      UnauthorizedError,
    );

    expect(comparePassword).toHaveBeenCalledExactlyOnceWith(PASSWORD, DUMMY_PASSWORD_HASH);
    expect(DUMMY_PASSWORD_HASH).toMatch(/^\$2b\$12\$/);
  });

  it('registra sucesso e cada motivo de falha, sem senha, hash nem token', async () => {
    const { id, email } = await createUser();
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});

    const { token } = await login({ email, password: PASSWORD }, IP);
    await login({ email, password: 'Errada@123' }, IP).catch(() => undefined);
    await login({ email: newEmail(), password: PASSWORD }, IP).catch(() => undefined);

    expect(accessLogs(info)).toEqual([
      expect.objectContaining({ event: 'access:login', ip: IP, target: id, result: 'success' }),
      expect.objectContaining({
        event: 'access:login',
        ip: IP,
        target: id,
        result: 'failure',
        reason: 'invalid-password',
      }),
      expect.objectContaining({
        event: 'access:login',
        ip: IP,
        result: 'failure',
        reason: 'user-not-found',
      }),
    ]);
    expect(accessLogs(info)[2]).not.toHaveProperty('target');

    const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { id } });
    const logged = JSON.stringify(info.mock.calls);
    for (const secret of [PASSWORD, 'Errada@123', passwordHash, token]) {
      expect(logged).not.toContain(secret);
    }
  });
});

describe('logout', () => {
  it('encerra a sessão e registra a saída, sem o token', async () => {
    const userId = crypto.randomUUID();
    const token = signSessionToken(userId);
    const session = verifySessionToken(token);
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});

    await logout(session, '203.0.113.7');

    expect(await isSessionRevoked(session.jti)).toBe(true);
    expect(JSON.parse(String(info.mock.calls[0]![0]))).toMatchObject({
      event: 'access:logout',
      ip: '203.0.113.7',
      target: userId,
    });
    expect(JSON.stringify(info.mock.calls)).not.toContain(token);

    info.mockRestore();
    await prisma.revokedSession.delete({ where: { jti: session.jti } });
  });
});
